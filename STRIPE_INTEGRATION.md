# Simple Stripe Integration for AI Agent Team

## 🚀 What We Just Built

A minimal Stripe integration that adds **real payments** to your existing expert marketplace with minimal changes.

## 📁 Files Created/Modified

### **Backend** (`/stock-analyzer/sa-backend/`)
1. `src/services/stripe.service.ts` - Simple Stripe wrapper
2. `src/routes/payment.ts` - 5 API endpoints for payment
3. `src/schemas/user.schema.ts` - Added `stripeCustomerId` field
4. `src/socket.ts` - Updated payment handling in `conversation:review`
5. `src/server.ts` - Added payment routes

### **Frontend** (`/stock-analyzer/sa-frontend/`)
1. `src/components/PaymentSetupModal.tsx` - Simple payment modal
2. `src/config.ts` - Added Stripe config

## 🔧 Setup Instructions

### 1. **Get Stripe API Keys**
1. Go to [Stripe Dashboard](https://dashboard.stripe.com)
2. Click "Developers" → "API keys"
3. Copy:
   - **Publishable key** (`pk_test_...`) → Frontend
   - **Secret key** (`sk_test_...`) → Backend

### 2. **Configure Environment Variables**

#### **Backend** (`sa-backend/.env`):
```bash
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...  # Optional for now
PLATFORM_FEE_PERCENT=20
```

#### **Frontend** (`sa-frontend/.env` or `sa-frontend/.env.local`):
```bash
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

### 3. **Install Dependencies**
```bash
cd /stock-analyzer/sa-backend
npm install stripe @types/stripe
```

### 4. **Start/Restart Services**
```bash
# Backend
cd /stock-analyzer/sa-backend
npm run dev

# Frontend  
cd /stock-analyzer/sa-frontend
npm run dev
```

## 🎯 How It Works (Simple Flow)

### **For Free Sessions** (No changes):
```
User chats → Session ends → Rate expert → Done
```

### **For Paid Sessions**:
```
1. User starts paid session (hourly rate)
2. Backend creates PaymentIntent with pre-authorization
3. User chats with expert
4. Session ends → Show SessionCompletionModal
5. If user clicks "Happy to pay":
   - Capture pre-authorized payment
   - Take 20% platform fee
   - Expert gets 80%
6. If user clicks "Not for now":
   - Release pre-authorization (no charge)
```

## 📱 API Endpoints Created

### **1. Setup Payment Method** (`POST /api/payment/setup`)
```bash
curl -X POST http://localhost:3040/api/payment/setup \
  -H "Authorization: Bearer <JWT_TOKEN>"
```
Returns: `{ clientSecret, stripeCustomerId }`

### **2. Create Payment for Session** (`POST /api/payment/create`)
```bash
curl -X POST http://localhost:3040/api/payment/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -d '{"conversationId": "...", "amount": 50, "currency": "usd"}'
```

### **3. Capture Payment** (`POST /api/payment/capture`)
```bash
curl -X POST http://localhost:3040/api/payment/capture \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -d '{"conversationId": "..."}'
```

### **4. Cancel Payment** (`POST /api/payment/cancel`)
```bash
curl -X POST http://localhost:3040/api/payment/cancel \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -d '{"conversationId": "..."}'
```

### **5. Check Payment Methods** (`GET /api/payment/methods`)
```bash
curl http://localhost:3040/api/payment/methods \
  -H "Authorization: Bearer <JWT_TOKEN>"
```

## 💡 Next Steps (Optional Enhancements)

### **Phase 2: Expert Payouts**
1. Add `stripeConnectId` to expert profiles
2. Create payout API: `POST /api/expert/payout`
3. Show earnings dashboard for experts

### **Phase 3: Admin Dashboard**
1. View all transactions
2. Process refunds
3. Monitor platform revenue

### **Phase 4: Advanced Features**
1. Subscription plans for users
2. Recurring payments for ongoing expert relationships
3. Invoice generation
4. Tax/VAT handling

## 🐛 Testing

### **Test Cards (Stripe Test Mode):**
- Success: `4242 4242 4242 4242`
- Decline: `4000 0000 0000 0002`
- Insufficient funds: `4000 0000 0000 9995`

### **Test Flow:**
1. Create test user/expert accounts
2. Start session with hourly rate
3. Complete session
4. Choose "Happy to pay"
5. Check Stripe dashboard for payment

## 🔐 Security Notes

1. **Never store card details** - Stripe handles PCI compliance
2. **Use HTTPS in production** - Required for Stripe
3. **Verify webhook signatures** - Prevents fake events
4. **Log all payment events** - For auditing

## 📞 Support

- **Stripe Docs**: https://stripe.com/docs
- **Test Mode**: All charges are fake, no real money
- **Webhook Testing**: Use `stripe listen` CLI for local testing

---

**That's it!** You now have real payments integrated with minimal changes to your existing system. Start with test mode, then go live when ready.