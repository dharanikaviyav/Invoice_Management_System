-- Create customers table
CREATE TABLE public.customers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  billing_address TEXT,
  gstin TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create products table
CREATE TABLE public.products (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  hsn_code TEXT,
  unit_price DECIMAL(12,2) NOT NULL DEFAULT 0,
  gst_rate DECIMAL(5,2) NOT NULL DEFAULT 18,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create invoices table
CREATE TABLE public.invoices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_number TEXT NOT NULL UNIQUE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Pending', 'Paid', 'Overdue')),
  subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
  cgst_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  sgst_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  igst_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  total_tax DECIMAL(12,2) NOT NULL DEFAULT 0,
  grand_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  notes TEXT,
  payment_terms TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create invoice_items table
CREATE TABLE public.invoice_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  hsn_code TEXT,
  quantity DECIMAL(10,2) NOT NULL DEFAULT 1,
  unit_price DECIMAL(12,2) NOT NULL DEFAULT 0,
  gst_rate DECIMAL(5,2) NOT NULL DEFAULT 18,
  cgst_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  sgst_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  igst_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  total_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX idx_invoices_customer_id ON public.invoices(customer_id);
CREATE INDEX idx_invoices_status ON public.invoices(status);
CREATE INDEX idx_invoices_invoice_date ON public.invoices(invoice_date);
CREATE INDEX idx_invoice_items_invoice_id ON public.invoice_items(invoice_id);

-- Enable Row Level Security (public access for now, no auth)
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;

-- Create policies for public access
CREATE POLICY "Allow all operations on customers" ON public.customers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on products" ON public.products FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on invoices" ON public.invoices FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on invoice_items" ON public.invoice_items FOR ALL USING (true) WITH CHECK (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_customers_updated_at
  BEFORE UPDATE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_invoices_updated_at
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to generate invoice number
CREATE OR REPLACE FUNCTION public.generate_invoice_number()
RETURNS TEXT AS $$
DECLARE
  year_prefix TEXT;
  next_number INTEGER;
  new_invoice_number TEXT;
BEGIN
  year_prefix := 'INV-' || TO_CHAR(CURRENT_DATE, 'YYYY') || '-';
  SELECT COALESCE(MAX(CAST(SUBSTRING(invoice_number FROM 10) AS INTEGER)), 0) + 1
  INTO next_number
  FROM public.invoices
  WHERE invoice_number LIKE year_prefix || '%';
  new_invoice_number := year_prefix || LPAD(next_number::TEXT, 5, '0');
  RETURN new_invoice_number;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Insert sample Indian customers
INSERT INTO public.customers (name, email, phone, billing_address, gstin) VALUES
('Rajesh Kumar', 'rajesh.kumar@email.com', '+91 98765 43210', '123 MG Road, Bengaluru, Karnataka 560001', '29AABCU9603R1ZM'),
('Priya Sharma', 'priya.sharma@email.com', '+91 98765 43211', '456 Park Street, Kolkata, West Bengal 700016', '19AABCU9603R1ZN'),
('Amit Patel', 'amit.patel@email.com', '+91 98765 43212', '789 SG Highway, Ahmedabad, Gujarat 380015', '24AABCU9603R1ZO'),
('Sunita Reddy', 'sunita.reddy@email.com', '+91 98765 43213', '321 Banjara Hills, Hyderabad, Telangana 500034', '36AABCU9603R1ZP'),
('Vikram Singh', 'vikram.singh@email.com', '+91 98765 43214', '654 Civil Lines, New Delhi 110054', '07AABCU9603R1ZQ'),
('Ananya Gupta', 'ananya.gupta@email.com', '+91 98765 43215', '987 Koregaon Park, Pune, Maharashtra 411001', '27AABCU9603R1ZR'),
('Karthik Nair', 'karthik.nair@email.com', '+91 98765 43216', '147 MG Road, Kochi, Kerala 682016', '32AABCU9603R1ZS'),
('Deepika Iyer', 'deepika.iyer@email.com', '+91 98765 43217', '258 Anna Nagar, Chennai, Tamil Nadu 600040', '33AABCU9603R1ZT'),
('Arun Mehta', 'arun.mehta@email.com', '+91 98765 43218', '369 Sector 17, Chandigarh 160017', '04AABCU9603R1ZU'),
('Neha Joshi', 'neha.joshi@email.com', '+91 98765 43219', '741 Vaishali Nagar, Jaipur, Rajasthan 302021', '08AABCU9603R1ZV');

-- Insert sample products
INSERT INTO public.products (name, description, hsn_code, unit_price, gst_rate) VALUES
('Web Development Services', 'Custom website development and design', '998314', 50000.00, 18),
('Mobile App Development', 'iOS and Android application development', '998314', 75000.00, 18),
('SEO Services', 'Search engine optimization monthly package', '998366', 15000.00, 18),
('Cloud Hosting (Annual)', 'Premium cloud hosting package', '998315', 25000.00, 18),
('UI/UX Design', 'User interface and experience design', '998314', 35000.00, 18),
('Digital Marketing', 'Complete digital marketing package', '998366', 20000.00, 18),
('Software License', 'Enterprise software license (annual)', '998316', 100000.00, 18),
('Consulting Services', 'IT consulting per hour', '998311', 5000.00, 18),
('Maintenance Package', 'Annual maintenance and support', '998314', 30000.00, 18),
('Training Services', 'Technical training per session', '999293', 10000.00, 18);