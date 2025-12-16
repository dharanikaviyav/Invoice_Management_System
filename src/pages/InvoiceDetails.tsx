import { useParams, useNavigate, Link } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { useInvoice, useUpdateInvoice, useDeleteInvoice } from '@/hooks/useInvoices';
import { formatCurrency, formatDate, numberToWords } from '@/lib/calculations';
import { generateInvoicePDF } from '@/lib/pdf-generator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ArrowLeft,
  Download,
  Printer,
  Trash2,
  Receipt,
  Building2,
  Calendar,
  CreditCard,
} from 'lucide-react';
import { InvoiceStatus } from '@/types/invoice';

const statusColors = {
  Draft: 'bg-secondary text-secondary-foreground',
  Pending: 'bg-amber-100 text-amber-800',
  Paid: 'bg-emerald-100 text-emerald-800',
  Overdue: 'bg-destructive/10 text-destructive',
};

const InvoiceDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: invoice, isLoading } = useInvoice(id);
  const updateInvoice = useUpdateInvoice();
  const deleteInvoice = useDeleteInvoice();

  const handleStatusChange = (status: InvoiceStatus) => {
    if (id) {
      updateInvoice.mutate({
        id,
        invoice: { status },
      });
    }
  };

  const handleDelete = () => {
    if (id) {
      deleteInvoice.mutate(id, {
        onSuccess: () => navigate('/invoices'),
      });
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    if (invoice) {
      generateInvoicePDF(invoice, invoice.customer, invoice.items || []);
    }
  };

  if (isLoading) {
    return (
      <MainLayout>
        <div className="space-y-6">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-[600px] w-full" />
        </div>
      </MainLayout>
    );
  }

  if (!invoice) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center py-12">
          <h2 className="text-2xl font-bold">Invoice not found</h2>
          <p className="text-muted-foreground">
            The invoice you're looking for doesn't exist.
          </p>
          <Link to="/invoices">
            <Button className="mt-4">Back to Invoices</Button>
          </Link>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-bold text-foreground">
                  {invoice.invoice_number}
                </h1>
                <Badge
                  className={
                    statusColors[invoice.status as keyof typeof statusColors]
                  }
                >
                  {invoice.status}
                </Badge>
              </div>
              <p className="text-muted-foreground">
                Created on {formatDate(invoice.created_at)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Select
              value={invoice.status}
              onValueChange={(value) =>
                handleStatusChange(value as InvoiceStatus)
              }
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Draft">Draft</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Paid">Paid</SelectItem>
                <SelectItem value="Overdue">Overdue</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="mr-2 h-4 w-4" />
              Print
            </Button>
            <Button variant="outline" onClick={handleDownloadPDF}>
              <Download className="mr-2 h-4 w-4" />
              PDF
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Invoice</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete this invoice? This action
                    cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDelete}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        {/* Invoice Preview */}
        <Card className="print:border-0 print:shadow-none">
          <CardContent className="p-8 print:p-0">
            {/* Invoice Header */}
            <div className="mb-8 flex items-start justify-between border-b pb-6">
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary">
                    <Receipt className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">Your Company Name</h2>
                    <p className="text-sm text-muted-foreground">
                      GST Billing System
                    </p>
                  </div>
                </div>
                <div className="mt-4 space-y-1 text-sm text-muted-foreground">
                  <p>123 Business Street</p>
                  <p>City, State 123456</p>
                  <p>GSTIN: 29AABCU9603R1ZM</p>
                </div>
              </div>
              <div className="text-right">
                <h1 className="text-3xl font-bold text-primary">TAX INVOICE</h1>
                <p className="mt-2 text-xl font-semibold">
                  {invoice.invoice_number}
                </p>
                <div className="mt-4 space-y-1 text-sm">
                  <div className="flex items-center justify-end gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>Date: {formatDate(invoice.invoice_date)}</span>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <CreditCard className="h-4 w-4 text-muted-foreground" />
                    <span>Due: {formatDate(invoice.due_date)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bill To */}
            <div className="mb-8 rounded-lg bg-accent/50 p-6">
              <div className="flex items-start gap-3">
                <Building2 className="h-5 w-5 text-muted-foreground" />
                <div>
                  <h3 className="font-semibold text-muted-foreground">
                    Bill To:
                  </h3>
                  <p className="mt-1 text-lg font-bold">
                    {invoice.customer?.name}
                  </p>
                  {invoice.customer?.billing_address && (
                    <p className="text-sm text-muted-foreground">
                      {invoice.customer.billing_address}
                    </p>
                  )}
                  {invoice.customer?.gstin && (
                    <p className="text-sm">
                      <span className="text-muted-foreground">GSTIN: </span>
                      {invoice.customer.gstin}
                    </p>
                  )}
                  {invoice.customer?.email && (
                    <p className="text-sm text-muted-foreground">
                      {invoice.customer.email}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="mb-8 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-primary hover:bg-primary">
                    <TableHead className="text-primary-foreground">#</TableHead>
                    <TableHead className="text-primary-foreground">
                      Description
                    </TableHead>
                    <TableHead className="text-primary-foreground">
                      HSN
                    </TableHead>
                    <TableHead className="text-center text-primary-foreground">
                      Qty
                    </TableHead>
                    <TableHead className="text-right text-primary-foreground">
                      Rate
                    </TableHead>
                    <TableHead className="text-center text-primary-foreground">
                      GST%
                    </TableHead>
                    <TableHead className="text-right text-primary-foreground">
                      Tax
                    </TableHead>
                    <TableHead className="text-right text-primary-foreground">
                      Amount
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoice.items?.map((item, index) => (
                    <TableRow key={item.id || index}>
                      <TableCell>{index + 1}</TableCell>
                      <TableCell className="font-medium">
                        {item.description}
                      </TableCell>
                      <TableCell>{item.hsn_code || '-'}</TableCell>
                      <TableCell className="text-center">
                        {Number(item.quantity)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(Number(item.unit_price))}
                      </TableCell>
                      <TableCell className="text-center">
                        {Number(item.gst_rate)}%
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(
                          Number(item.cgst_amount) +
                            Number(item.sgst_amount) +
                            Number(item.igst_amount)
                        )}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(Number(item.total_amount))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Totals */}
            <div className="flex justify-end">
              <div className="w-full max-w-sm space-y-2">
                <div className="flex justify-between py-2">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">
                    {formatCurrency(Number(invoice.subtotal))}
                  </span>
                </div>
                {Number(invoice.cgst_total) > 0 && (
                  <>
                    <div className="flex justify-between py-2">
                      <span className="text-muted-foreground">CGST</span>
                      <span className="font-medium">
                        {formatCurrency(Number(invoice.cgst_total))}
                      </span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-muted-foreground">SGST</span>
                      <span className="font-medium">
                        {formatCurrency(Number(invoice.sgst_total))}
                      </span>
                    </div>
                  </>
                )}
                {Number(invoice.igst_total) > 0 && (
                  <div className="flex justify-between py-2">
                    <span className="text-muted-foreground">IGST</span>
                    <span className="font-medium">
                      {formatCurrency(Number(invoice.igst_total))}
                    </span>
                  </div>
                )}
                <div className="border-t-2 border-primary pt-4">
                  <div className="flex justify-between text-xl font-bold">
                    <span>Grand Total</span>
                    <span className="text-primary">
                      {formatCurrency(Number(invoice.grand_total))}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Amount in Words */}
            <div className="mt-6 rounded-lg bg-accent/30 p-4">
              <p className="text-sm italic">
                <span className="font-semibold">Amount in Words: </span>
                {numberToWords(Number(invoice.grand_total))}
              </p>
            </div>

            {/* Notes & Payment Terms */}
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {invoice.notes && (
                <div>
                  <h4 className="font-semibold text-muted-foreground">Notes</h4>
                  <p className="mt-2 text-sm">{invoice.notes}</p>
                </div>
              )}
              {invoice.payment_terms && (
                <div>
                  <h4 className="font-semibold text-muted-foreground">
                    Payment Terms
                  </h4>
                  <p className="mt-2 text-sm">{invoice.payment_terms}</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="mt-12 border-t pt-6 text-center">
              <p className="text-sm text-muted-foreground">
                Thank you for your business!
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
};

export default InvoiceDetails;
