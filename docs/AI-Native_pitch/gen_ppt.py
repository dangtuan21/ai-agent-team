from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)

DARK = RGBColor(0x1E, 0x1E, 0x2E)
ACCENT = RGBColor(0x7D, 0xC4, 0xFF)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
LIGHT = RGBColor(0xCC, 0xCC, 0xDD)
GREEN = RGBColor(0x4E, 0xC9, 0xB0)
YELLOW = RGBColor(0xFF, 0xD7, 0x00)

def add_bg(slide):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = DARK

def add_title(slide, text, top=Inches(0.5), left=Inches(0.8), size=Pt(36)):
    txBox = slide.shapes.add_textbox(left, top, Inches(11.5), Inches(0.8))
    tf = txBox.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = text
    p.font.size = size
    p.font.color.rgb = WHITE
    p.font.bold = True

def add_subtitle(slide, text, top=Inches(1.3), left=Inches(0.8), size=Pt(18)):
    txBox = slide.shapes.add_textbox(left, top, Inches(11.5), Inches(0.5))
    tf = txBox.text_frame
    p = tf.paragraphs[0]
    p.text = text
    p.font.size = size
    p.font.color.rgb = LIGHT

def add_body(slide, lines, top=Inches(2.0), left=Inches(0.8), width=Inches(11.5), size=Pt(16)):
    txBox = slide.shapes.add_textbox(left, top, width, Inches(5.0))
    tf = txBox.text_frame
    tf.word_wrap = True
    for i, line in enumerate(lines):
        if i == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        p.text = line
        p.font.size = size
        p.font.color.rgb = WHITE
        p.space_after = Pt(6)

def add_bullet_body(slide, items, top=Inches(2.0), left=Inches(0.8), width=Inches(11.5), size=Pt(16)):
    txBox = slide.shapes.add_textbox(left, top, width, Inches(5.0))
    tf = txBox.text_frame
    tf.word_wrap = True
    for i, item in enumerate(items):
        if i == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        p.text = f"• {item}"
        p.font.size = size
        p.font.color.rgb = WHITE
        p.space_after = Pt(6)

def add_code_block(slide, code, top=Inches(2.0), left=Inches(0.8), width=Inches(11.5), height=Inches(4.5)):
    txBox = slide.shapes.add_textbox(left, top, width, height)
    tf = txBox.text_frame
    tf.word_wrap = True
    for i, line in enumerate(code.split('\n')):
        if i == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        p.text = line
        p.font.size = Pt(14)
        p.font.color.rgb = GREEN
        p.font.name = 'Courier New'
        p.space_after = Pt(2)

def add_two_col(slide, left_items, right_items, top=Inches(2.0), size=Pt(15)):
    # Left column
    txBox = slide.shapes.add_textbox(Inches(0.8), top, Inches(5.5), Inches(5.0))
    tf = txBox.text_frame
    tf.word_wrap = True
    for i, item in enumerate(left_items):
        if i == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        p.text = f"• {item}"
        p.font.size = size
        p.font.color.rgb = WHITE
        p.space_after = Pt(6)
    # Right column
    txBox2 = slide.shapes.add_textbox(Inches(7.0), top, Inches(5.5), Inches(5.0))
    tf2 = txBox2.text_frame
    tf2.word_wrap = True
    for i, item in enumerate(right_items):
        if i == 0:
            p = tf2.paragraphs[0]
        else:
            p = tf2.add_paragraph()
        p.text = f"• {item}"
        p.font.size = size
        p.font.color.rgb = WHITE
        p.space_after = Pt(6)

# ── Slide 1: Title ──
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide)
add_title(slide, "Stock Analyzer + Agent Monitor", top=Inches(2.0), size=Pt(44))
add_subtitle(slide, "AI-Powered Stock Analysis · Expert Marketplace · Transparent Agent Monitoring", top=Inches(3.0), size=Pt(20))
add_body(slide, ["Full-stack application with multi-agent AI analysis, real-time expert chat, and passive agent monitoring"], top=Inches(4.0), size=Pt(16))

# ── Slide 2: System Architecture ──
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide)
add_title(slide, "System Architecture")
add_code_block(slide, """                    ┌──────────────┐
                    │  sa-frontend  │  Port 6040
                    └──────┬───────┘
                           │ HTTP + WebSocket
                           ▼
               ┌───────────────────────┐
               │     sa-backend         │  Port 3040
               └───────────┬───────────┘
                           │
            ┌──────────────┼──────────────┐
            ▼              ▼              ▼
      ┌──────────┐  ┌──────────┐  ┌──────────┐
      │    DB    │  │ sa-ai    │  │ Socket   │
      │          │  │ Port 7040 │  │ Real-time│
      └──────────┘  └──────────┘  └──────────┘""", top=Inches(1.5))

add_body(slide, [
    "sa-frontend (6040): Dashboard UI, expert chat",
    "sa-backend (3040): Auth, expert management, AI proxy, real-time signaling",
    "sa-ai (7040): Multi-agent AI stock analysis"
], top=Inches(5.5), size=Pt(14))

# ── Slide 3: AI Stock Analysis ──
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide)
add_title(slide, "AI Stock Analysis — Multi-Agent Pipeline")
add_subtitle(slide, "5 specialized agents analyze in parallel, orchestrator synthesizes final recommendation")
add_bullet_body(slide, [
    "Market Data — Current price, volume, price history",
    "Technical — RSI, MACD, moving averages, support/resistance",
    "Fundamental — P/E ratio, EPS, market cap, 52-week range",
    "Sentiment — News articles, analyst ratings, sentiment score",
    "Risk — Volatility, entry zone, stop-loss level"
], top=Inches(2.0))

# ── Slide 4: Expert Marketplace Flow ──
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide)
add_title(slide, "Expert Marketplace")
add_subtitle(slide, "Connect users with human analysts for real-time chat — free or hourly paid sessions")
add_code_block(slide, """User clicks "Talk to an Expert"
  → Selects expert + pricing mode (free or $X/hr)
    → Socket request sent to expert
      → Expert accepts → Real-time chat begins
        → Expert ends session → "Session Complete" dialog
          → User reviews, rates, decides on payment (if hourly)""", top=Inches(2.0), height=Inches(3.0))
add_bullet_body(slide, [
    "Stripe Integration — real credit card processing via PaymentIntent",
    "Session Timer — tracks elapsed time during active conversations",
    "Secure Checkout — card details never touch our servers"
], top=Inches(5.0), size=Pt(14))

# ── Slide 5: User Journey ──
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide)
add_title(slide, "User Journey")
add_two_col(slide, [
    "Sign Up & Sign In (Member role)",
    "Ask AI for stock analysis",
    "AI analyzes across 5 dimensions",
    "Results: recommendation, charts, news",
    "Talk to a Human Expert (optional)",
    "Select expert + pricing (free or $X/hr)",
    "Real-time chat with expert",
    "Session Complete: rate & pay"
], [
    "Expert sets pricing (free / hourly)",
    "Expert toggles status: Active / Busy / Away",
    "Accept user requests from Waiting list",
    "Real-time chat with user",
    "End conversation when done",
    "View billing history & ratings"
], size=Pt(14))

# ── Slide 6: UI Features ──
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide)
add_title(slide, "UI Features")
add_bullet_body(slide, [
    "Landing page — centered input with example chips, transitions to dashboard on first query",
    "4-column resizable dashboard — Chat | AI Insights | Technical/Fundamental/News tabs | Watchlist",
    "Dark mode toggle",
    "Expert view — waiting queue, work status controls, settings page for nickname & pricing",
    "Session Complete dialog — star rating + payment decision",
    "Payments page — view paid session history"
], top=Inches(2.0))

# ── Slide 7: Agent Monitor Overview ──
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide)
add_title(slide, "Agent Monitor")
add_subtitle(slide, "Transparent, generic monitoring for AI agent teams — zero coupling with agents")
add_bullet_body(slide, [
    "Zero Coupling — Agents have NO knowledge of the monitoring system",
    "Generic — Works with any agent system via YAML configuration",
    "Transparent — Passive monitoring through log files",
    "Session-Aware — Tracks individual executions with session IDs",
    "Real-time — SSE-based live updates",
    "In-Memory — Sessions stored in-memory, re-parsed from logs on restart"
], top=Inches(2.0))

# ── Slide 8: Agent Monitor Architecture ──
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide)
add_title(slide, "Agent Monitor — Architecture")
add_code_block(slide, """Agents (sa-ai)  →  Log Files  →  Log Watcher  →  Parser
                                   ↓
                             Team Discovery
                                   ↓
                             Session Tracker (In-Memory)
                                   ↓
                             SSE Server
                                   ↓
                             Frontend Dashboard""", top=Inches(1.5), height=Inches(3.5))
add_two_col(slide, [
    "Log Watcher — monitors log directories (chokidar)",
    "Log Parser — configurable regex patterns",
    "Team Discovery — YAML config files",
    "Session Tracker — aggregates agent statuses"
], [
    "SSE Server — real-time updates to clients",
    "REST API — teams, sessions, configuration",
    "Dashboard — team/session hierarchy",
    "SSE Client — EventSource for live updates"
], top=Inches(5.0), size=Pt(14))

# ── Slide 9: Quick Reference ──
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide)
add_title(slide, "Quick Reference")
add_body(slide, [
    "Chat with AI          →  User ✅  |  Expert —",
    "Request an expert     →  User ✅  |  Expert —",
    "Accept user requests  →  User —   |  Expert ✅",
    "Set pricing           →  User —   |  Expert ✅",
    "Session review & pay  →  User ✅  |  Expert —",
    "View payment history  →  User ✅  |  Expert ✅",
    "Set nickname          →  User ✅  |  Expert ✅"
], top=Inches(2.0), size=Pt(18))

# ── Slide 10: Thank You ──
slide = prs.slides.add_slide(prs.slide_layouts[6])
add_bg(slide)
add_title(slide, "Thank You", top=Inches(2.5), size=Pt(48))
add_subtitle(slide, "Stock Analyzer + Agent Monitor", top=Inches(3.5), size=Pt(22))
add_body(slide, [
    "AI-powered stock analysis · Expert marketplace · Transparent agent monitoring",
    "Stripe payments · Real-time WebSocket/SSE · Multi-agent pipeline"
], top=Inches(4.5), size=Pt(16))

out = "/Users/tuandang/Documents/Claude/Projects/ai-agent-team/docs/AI-Native_pitch/AI-Native-Demo.pptx"
prs.save(out)
print(f"Saved: {out}")
