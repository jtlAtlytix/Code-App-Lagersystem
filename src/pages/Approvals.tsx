import { useState } from 'react';
import { useAppStore } from '@/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { CheckCircle, XCircle, Clock, Eye, AlertCircle } from 'lucide-react';
import { ApprovalRequest } from '@/types';
import { formatCurrency, formatDate } from '@/utils/format';
import { useToast } from '@/hooks/use-toast';
import { createBCSandboxPO, sendToTeams } from '@/integrations/mockGateways';

export default function Approvals() {
  const { approvalRequests, updateApprovalRequest } = useAppStore();
  const [selectedRequest, setSelectedRequest] = useState<ApprovalRequest | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const pendingRequests = approvalRequests.filter(req => req.status === 'pending');
  const processedRequests = approvalRequests.filter(req => req.status !== 'pending');

  const handleApprove = async (request: ApprovalRequest) => {
    setIsProcessing(true);
    
    try {
      // Create BC Sandbox PO
      const bcResponse = await createBCSandboxPO({
        supplierId: 'mock-supplier',
        orderLines: request.orderLines.map(line => ({
          productId: line.productId,
          qty: line.qty,
          unitCost: line.unitCost
        })),
        totalAmount: request.totalAmount
      });

      if (bcResponse.ok) {
        // Update approval request
        updateApprovalRequest(request.id, {
          status: 'approved',
          approvedAt: new Date().toISOString(),
          poNumber: bcResponse.poNumber,
          metadata: {
            bcOrderId: bcResponse.bcOrderId
          }
        });

        // Send Teams notification
        await sendToTeams(
          `Indkøbsordre ${request.title} er godkendt og oprettet som PO ${bcResponse.poNumber}`,
          request.requestedBy
        );

        toast({
          title: "Ordre godkendt",
          description: `PO ${bcResponse.poNumber} er oprettet i BC Sandbox`
        });
      }
    } catch (error) {
      toast({
        title: "Fejl",
        description: "Kunne ikke oprette indkøbsordre",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedRequest || !rejectionReason.trim()) return;
    
    setIsProcessing(true);
    
    try {
      updateApprovalRequest(selectedRequest.id, {
        status: 'rejected',
        rejectedAt: new Date().toISOString(),
        rejectionReason
      });

      // Send Teams notification
      await sendToTeams(
        `Indkøbsordre ${selectedRequest.title} er afvist: ${rejectionReason}`,
        selectedRequest.requestedBy
      );

      toast({
        title: "Ordre afvist",
        description: "Afvisningen er sendt til anmoder"
      });

      setIsRejectOpen(false);
      setRejectionReason('');
      setSelectedRequest(null);
    } catch (error) {
      toast({
        title: "Fejl",
        description: "Kunne ikke afvise ordren",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const showRequestDetail = (request: ApprovalRequest) => {
    setSelectedRequest(request);
    setIsDetailOpen(true);
  };

  const getStatusIcon = (status: ApprovalRequest['status']) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'approved': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'rejected': return <XCircle className="h-4 w-4 text-red-500" />;
    }
  };

  const getStatusBadge = (status: ApprovalRequest['status']) => {
    switch (status) {
      case 'pending': return <Badge variant="default">Afventer</Badge>;
      case 'approved': return <Badge variant="secondary">Godkendt</Badge>;
      case 'rejected': return <Badge variant="destructive">Afvist</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Godkendelser</h1>
        <p className="text-muted-foreground">
          Ventende godkendelser og workflow
        </p>
      </div>

      {/* Pending Approvals */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-yellow-500" />
            Afventer godkendelse ({pendingRequests.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {pendingRequests.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle className="mx-auto h-12 w-12 text-green-500 mb-4" />
              <p className="text-muted-foreground">Ingen ventende godkendelser</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Anmodning</TableHead>
                  <TableHead>Anmoder</TableHead>
                  <TableHead>Dato</TableHead>
                  <TableHead>Beløb</TableHead>
                  <TableHead>Handlinger</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingRequests.map(request => (
                  <TableRow key={request.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{request.title}</p>
                        <p className="text-sm text-muted-foreground">{request.description}</p>
                      </div>
                    </TableCell>
                    <TableCell>{request.requestedBy}</TableCell>
                    <TableCell>{formatDate(request.requestedAt)}</TableCell>
                    <TableCell>{formatCurrency(request.totalAmount)}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => showRequestDetail(request)}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          Detaljer
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleApprove(request)}
                          disabled={isProcessing}
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Godkend
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => {
                            setSelectedRequest(request);
                            setIsRejectOpen(true);
                          }}
                          disabled={isProcessing}
                        >
                          <XCircle className="h-4 w-4 mr-2" />
                          Afvis
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Processed Approvals */}
      {processedRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Behandlede godkendelser</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Anmodning</TableHead>
                  <TableHead>Anmoder</TableHead>
                  <TableHead>Behandlet</TableHead>
                  <TableHead>Beløb</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {processedRequests.map(request => (
                  <TableRow key={request.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(request.status)}
                        {getStatusBadge(request.status)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{request.title}</p>
                        {request.status === 'rejected' && request.rejectionReason && (
                          <p className="text-sm text-red-600">{request.rejectionReason}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{request.requestedBy}</TableCell>
                    <TableCell>
                      {formatDate(request.approvedAt || request.rejectedAt || '')}
                    </TableCell>
                    <TableCell>{formatCurrency(request.totalAmount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Request Detail Dialog */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Detaljer for godkendelsesanmodning</DialogTitle>
          </DialogHeader>
          
          {selectedRequest && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Titel</Label>
                  <p className="font-medium">{selectedRequest.title}</p>
                </div>
                <div>
                  <Label>Anmoder</Label>
                  <p>{selectedRequest.requestedBy}</p>
                </div>
                <div>
                  <Label>Dato</Label>
                  <p>{formatDate(selectedRequest.requestedAt)}</p>
                </div>
                <div>
                  <Label>Total beløb</Label>
                  <p className="font-medium text-lg">{formatCurrency(selectedRequest.totalAmount)}</p>
                </div>
              </div>
              
              <div>
                <Label>Beskrivelse</Label>
                <p className="text-sm text-muted-foreground mt-1">{selectedRequest.description}</p>
              </div>
              
              <div>
                <Label>Ordrelinjer</Label>
                <Table className="mt-2">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Produkt</TableHead>
                      <TableHead>Antal</TableHead>
                      <TableHead>Enhedspris</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Begrundelse</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedRequest.orderLines.map((line, index) => (
                      <TableRow key={index}>
                        <TableCell>{line.productName}</TableCell>
                        <TableCell>{line.qty}</TableCell>
                        <TableCell>{formatCurrency(line.unitCost)}</TableCell>
                        <TableCell>{formatCurrency(line.totalCost)}</TableCell>
                        <TableCell className="text-sm">{line.reason}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Rejection Dialog */}
      <Dialog open={isRejectOpen} onOpenChange={setIsRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Afvis godkendelsesanmodning</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="rejection-reason">Begrundelse for afvisning *</Label>
              <Textarea
                id="rejection-reason"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Angiv hvorfor anmodningen afvises..."
                rows={4}
                className="mt-1"
              />
            </div>
            
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsRejectOpen(false)}>
                Annuller
              </Button>
              <Button 
                variant="destructive" 
                onClick={handleReject}
                disabled={!rejectionReason.trim() || isProcessing}
              >
                {isProcessing ? 'Behandler...' : 'Afvis ordre'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}