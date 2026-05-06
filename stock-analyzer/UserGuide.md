# Stock Analyzer — User Guide

## For Normal Users

### 1. Sign Up & Sign In

1. Go to the app URL
2. Click **Sign In** (top right) → **Register**
3. Enter your email, password, and choose **Member** role
4. Click register — you'll be logged in automatically

### 2. Ask AI for Stock Analysis

1. On the chat page, type a stock question like:
   - *"Should I buy AAPL now?"*
   - *"What's the fair value of MSFT?"*
   - *"Compare NVDA with AMD"*
2. The AI analyzes across 5 dimensions: market data, technicals, fundamentals, sentiment, and risk
3. Results appear in the right panels — recommendation, charts, news, watchlist

### 3. Talk to a Human Expert (Optional)

1. Click the **purple tag icon** in the chat input bar
2. A modal shows active experts with their pricing:
   - **Free** — no charge
   - **$X/hr** — hourly paid session (processed securely via **Stripe**)
3. Select an expert, choose a pricing option, and click **Confirm**
4. Wait for the expert to accept — you'll see *"Expert has joined"*

### 4. During the Session

- Chat with the expert in real time
- Both sides see messages instantly

### 5. Session Complete

1. When the expert ends the session, a **Session Complete** dialog appears
2. Rate your experience (1–5 stars)
3. If you chose hourly rate — decide:
   - **Happy to pay** — a secure Stripe card form appears. Enter your card details and click **Pay Now**. Payment is processed instantly.
   - **Not for now** — no charge
4. Click **Submit**

**Test cards (Stripe test mode):**
- `4242 4242 4242 4242` — Always succeeds
- Any future expiry date (e.g., 12/28)
- Any 3-digit CVC (e.g., 123)

### 6. Payments & Settings

- Click **Hi yourname ▼** → **Payments** to see your paid sessions
- Click **Hi yourname ▼** → **Settings** to set your nickname
- Your card details are handled securely by Stripe — they never touch our servers

---

## For Experts

### 1. Sign Up as Expert

1. Register with **Expert** role — you must provide a nickname (this is your public name)
2. After login, you'll land on the Expert Chat page

### 2. Set Up Your Pricing

1. Click **Hi yourname ▼** → **Settings**
2. Set your **Nickname** (how users see you)
3. Choose pricing modes:
   - **Free Mode** — offer free consultations
   - **Hourly Rate Mode** — set your hourly rate (e.g., $50/hr)
4. Click **Save Changes**

### 3. Set Your Availability

At the top of the Expert page, toggle your status:

| Status | Meaning |
|--------|---------|
| **Active** | You appear in the expert list, ready for requests |
| **Busy** | Auto-set when you're in a conversation |
| **Away** | Hidden from the expert list |

Toggle to **Active** to start receiving requests.

### 4. Accept a User Request

1. When a user requests your help, they appear in your **Waiting** list
2. Click the user's name to accept the conversation
3. Your status changes to **Busy** automatically

### 5. Chat & End the Session

1. Chat in real time with the user
2. When done, click **End Conversation**
3. Your status returns to **Active**

### 6. View Your Billing

- Click **Billing** in the sidebar to see all paid sessions
- Shows: date, user, your rate, and their rating

---

## Quick Reference

| Action | User | Expert |
|--------|------|--------|
| Chat with AI | ✅ | — |
| Request an expert | ✅ | — |
| Accept user requests | — | ✅ |
| Set pricing | — | ✅ |
| Session review & payment | ✅ | — |
| View payment history | ✅ | ✅ |
| Set nickname | ✅ | ✅ |
