"""
AdaptScore Micro-Clip 1: BODMAS Mastery & Parallel Chunking (subconcept_tag: bodmas_basics)
- Full ~80-second coaching-grade visual lesson with bottom teacher captions
- Covers: BODMAS Ladder, -0.25 Left-to-Right Trap, Mental x5 Shortcut, & IBPS/SBI Level-2 Example
- Built with Manim Community Edition (MIT License — 100% copyright-safe for commercial use)
- Uses native Text/Shapes (ZERO LaTeX installation required on Windows)
"""
from manim import (
    Scene,
    Text,
    RoundedRectangle,
    Rectangle,
    Line,
    VGroup,
    FadeIn,
    FadeOut,
    Write,
    Create,
    Indicate,
    UP,
    DOWN,
    LEFT,
    RIGHT,
    ORIGIN,
    WHITE,
)

BG_DARK = "#0B1220"
CARD_BG = "#111C2E"
CAPTION_BG = "#070D19"
ACCENT_BLUE = "#38BDF8"
ACCENT_GREEN = "#10B981"
ACCENT_AMBER = "#F59E0B"
ACCENT_RED = "#EF4444"
ACCENT_PURPLE = "#A78BFA"
TEXT_MUTED = "#94A3B8"
TEXT_LIGHT = "#E2E8F0"


class BodmasBasicsClip(Scene):
    def show_caption(self, text_str, prev_caption=None):
        bar = Rectangle(width=13.2, height=0.95, color="#1E293B", fill_color=CAPTION_BG, fill_opacity=0.95)
        bar.to_edge(DOWN, buff=0.18)
        txt = Text(text_str, font_size=22, color=TEXT_LIGHT)
        if txt.width > 12.4:
            txt.scale_to_fit_width(12.4)
        txt.move_to(bar.get_center())
        group = VGroup(bar, txt)
        if prev_caption is not None:
            self.play(FadeOut(prev_caption, run_time=0.25), FadeIn(group, run_time=0.3))
        else:
            self.play(FadeIn(group, run_time=0.35))
        return group

    def construct(self):
        self.camera.background_color = BG_DARK
        caption = None

        # =====================================================================
        # PART 1: INTRO & WHY BODMAS MATTERS IN IBPS / SBI PRELIMS (~14 sec)
        # =====================================================================
        badge = Text("ADAPTSCORE  •  IBPS & SBI PRELIMS", font_size=22, color=ACCENT_BLUE, weight="BOLD")
        title = Text("BODMAS & Parallel Chunking", font_size=46, color=WHITE, weight="BOLD")
        sub = Text("Turn 5-mark Simplification into guaranteed speed points", font_size=24, color=TEXT_MUTED)
        intro = VGroup(badge, title, sub).arrange(DOWN, buff=0.35).move_to(UP * 0.4)

        self.play(FadeIn(intro, shift=UP * 0.25), run_time=1.0)
        caption = self.show_caption(
            "In IBPS & SBI Prelims, 5–10 marks come directly from Simplification—speed + zero silly mistakes win.",
            caption,
        )
        self.wait(3.8)
        self.play(FadeOut(intro, shift=UP * 0.2), run_time=0.6)

        # Visual BODMAS Priority Ladder
        hdr1 = Text("THE BODMAS PRIORITY LADDER", font_size=24, color=ACCENT_AMBER, weight="BOLD").to_edge(UP, buff=0.45)
        steps_data = [
            ("1. B", "Brackets  ( ), [ ], { }", ACCENT_PURPLE),
            ("2. O", "Of / Orders  (20% of 150,  5²,  √144)", ACCENT_BLUE),
            ("3. D / M", "Divide & Multiply  (left to right)", ACCENT_GREEN),
            ("4. A / S", "Add & Subtract  (always LAST)", ACCENT_AMBER),
        ]
        ladder_rows = VGroup()
        for code, desc, col in steps_data:
            row_bg = RoundedRectangle(corner_radius=0.16, width=10.6, height=0.88, color=col, fill_color=CARD_BG, fill_opacity=1)
            code_txt = Text(code, font_size=26, color=col, weight="BOLD")
            desc_txt = Text(desc, font_size=24, color=WHITE)
            code_txt.move_to(row_bg.get_left() + RIGHT * 1.15)
            desc_txt.next_to(code_txt, RIGHT, buff=0.6)
            ladder_rows.add(VGroup(row_bg, code_txt, desc_txt))
        ladder_rows.arrange(DOWN, buff=0.22).move_to(UP * 0.25)

        self.play(FadeIn(hdr1), run_time=0.5)
        for row in ladder_rows:
            self.play(FadeIn(row, shift=RIGHT * 0.25), run_time=0.6)
        caption = self.show_caption(
            "Always solve Brackets & 'Of' first, then Divide/Multiply left-to-right, and Add/Subtract LAST.",
            caption,
        )
        self.wait(4.5)
        self.play(FadeOut(hdr1, ladder_rows), run_time=0.7)

        # =====================================================================
        # PART 2: THE -0.25 NEGATIVE MARKING TRAP (~16 sec)
        # =====================================================================
        hdr2 = Text("COMMON EXAM TRAP  (−0.25 NEGATIVE MARKING)", font_size=23, color=ACCENT_RED, weight="BOLD").to_edge(UP, buff=0.45)
        trap_q = Text("18  +  24  ÷  6  ×  2   =   ?", font_size=42, color=WHITE, weight="BOLD").move_to(UP * 1.9)

        self.play(FadeIn(hdr2), Write(trap_q), run_time=1.0)
        caption = self.show_caption(
            "Watch how rushing left-to-right traps students on an easy 1-mark Prelims question.",
            caption,
        )
        self.wait(2.8)

        wrong_card = RoundedRectangle(corner_radius=0.2, width=5.6, height=2.5, color=ACCENT_RED, fill_color="#2A1215", fill_opacity=1)
        wrong_title = Text("WRONG (Left to Right)", font_size=22, color=ACCENT_RED, weight="BOLD")
        wrong_s1 = Text("18 + 24 = 42", font_size=26, color=TEXT_LIGHT)
        wrong_s2 = Text("42 ÷ 6 × 2 = 14  ✗", font_size=26, color=ACCENT_RED, weight="BOLD")
        wrong_grp = VGroup(wrong_card, VGroup(wrong_title, wrong_s1, wrong_s2).arrange(DOWN, buff=0.25).move_to(wrong_card))

        right_card = RoundedRectangle(corner_radius=0.2, width=5.6, height=2.5, color=ACCENT_GREEN, fill_color="#07261B", fill_opacity=1)
        right_title = Text("CORRECT (BODMAS)", font_size=22, color=ACCENT_GREEN, weight="BOLD")
        right_s1 = Text("24 ÷ 6 = 4  →  4 × 2 = 8", font_size=25, color=TEXT_LIGHT)
        right_s2 = Text("18 + 8 = 26  ✓", font_size=28, color=ACCENT_GREEN, weight="BOLD")
        right_grp = VGroup(right_card, VGroup(right_title, right_s1, right_s2).arrange(DOWN, buff=0.25).move_to(right_card))

        compare = VGroup(wrong_grp, right_grp).arrange(RIGHT, buff=0.6).move_to(DOWN * 0.3)

        self.play(FadeIn(wrong_grp, shift=LEFT * 0.2), run_time=0.9)
        caption = self.show_caption(
            "Adding 18 + 24 first gives 14—which is ALWAYS Option A as a decoy trap!",
            caption,
        )
        self.wait(3.2)

        self.play(FadeIn(right_grp, shift=RIGHT * 0.2), run_time=0.9)
        self.play(Indicate(right_s2, color=ACCENT_GREEN), run_time=0.8)
        caption = self.show_caption(
            "With BODMAS: solve 24 ÷ 6 = 4 first, multiply 4 × 2 = 8, then add 18 to get 26.",
            caption,
        )
        self.wait(3.6)
        self.play(FadeOut(hdr2, trap_q, compare), run_time=0.7)

        # =====================================================================
        # PART 3: SPEED TRICK — PARALLEL CHUNKING + MENTAL ×5 HACK (~20 sec)
        # =====================================================================
        hdr3 = Text("SPEED TRICK: PARALLEL CHUNKING", font_size=24, color=ACCENT_BLUE, weight="BOLD").to_edge(UP, buff=0.45)
        ex1_box = RoundedRectangle(corner_radius=0.2, width=10.6, height=1.35, color=ACCENT_BLUE, fill_color=CARD_BG, fill_opacity=1)
        ex1_txt = Text("24 × 5   +   84 ÷ 7   −   18   =   ?", font_size=40, color=WHITE, weight="BOLD")
        ex1_grp = VGroup(ex1_box, ex1_txt).move_to(UP * 1.85)

        self.play(FadeIn(hdr3), Create(ex1_box), Write(ex1_txt), run_time=1.2)
        caption = self.show_caption(
            "Separate the expression at + and − signs so you can solve × and ÷ chunks in parallel.",
            caption,
        )
        self.wait(3.2)

        c1_bg = RoundedRectangle(corner_radius=0.18, width=5.2, height=1.85, color=ACCENT_GREEN, fill_color=CARD_BG, fill_opacity=1)
        c1_t1 = Text("Chunk 1:  24 × 5", font_size=26, color=ACCENT_GREEN, weight="BOLD")
        c1_t2 = Text("Mental ×5 Hack: Half × 10", font_size=20, color=TEXT_MUTED)
        c1_t3 = Text("12 × 10  =  120", font_size=30, color=WHITE, weight="BOLD")
        c1_grp = VGroup(c1_bg, VGroup(c1_t1, c1_t2, c1_t3).arrange(DOWN, buff=0.16).move_to(c1_bg))

        c2_bg = RoundedRectangle(corner_radius=0.18, width=5.2, height=1.85, color=ACCENT_BLUE, fill_color=CARD_BG, fill_opacity=1)
        c2_t1 = Text("Chunk 2:  84 ÷ 7", font_size=26, color=ACCENT_BLUE, weight="BOLD")
        c2_t2 = Text("Direct Table Recall (7 × 12)", font_size=20, color=TEXT_MUTED)
        c2_t3 = Text("=  12", font_size=30, color=WHITE, weight="BOLD")
        c2_grp = VGroup(c2_bg, VGroup(c2_t1, c2_t2, c2_t3).arrange(DOWN, buff=0.16).move_to(c2_bg))

        chunks = VGroup(c1_grp, c2_grp).arrange(RIGHT, buff=0.6).move_to(DOWN * 0.05)

        self.play(FadeIn(c1_grp, shift=UP * 0.2), run_time=0.9)
        caption = self.show_caption(
            "Shortcut for ×5: halve 24 to get 12, then add a zero → 120 mentally with zero rough work!",
            caption,
        )
        self.wait(3.8)

        self.play(FadeIn(c2_grp, shift=UP * 0.2), run_time=0.8)
        caption = self.show_caption(
            "At the same time, 84 ÷ 7 = 12. Now combine all three numbers in one mental step.",
            caption,
        )
        self.wait(3.2)

        ans1 = Text("120  +  12  −  18   =   114  ✓", font_size=36, color=ACCENT_AMBER, weight="BOLD").move_to(DOWN * 1.75)
        self.play(Write(ans1), run_time=1.0)
        self.play(Indicate(ans1, color=ACCENT_GREEN), run_time=0.8)
        self.wait(2.8)
        self.play(FadeOut(hdr3, ex1_grp, chunks, ans1), run_time=0.7)

        # =====================================================================
        # PART 4: REAL IBPS / SBI PRELIMS LEVEL-2 EXAMPLE (~20 sec)
        # =====================================================================
        hdr4 = Text("IBPS / SBI PRELIMS LEVEL-2 EXAMPLE", font_size=24, color=ACCENT_PURPLE, weight="BOLD").to_edge(UP, buff=0.45)
        ex2_box = RoundedRectangle(corner_radius=0.2, width=11.4, height=1.35, color=ACCENT_PURPLE, fill_color=CARD_BG, fill_opacity=1)
        ex2_txt = Text("20% of 150   +   (48 ÷ 6) × 4   −   12   =   ?", font_size=36, color=WHITE, weight="BOLD")
        ex2_grp = VGroup(ex2_box, ex2_txt).move_to(UP * 1.85)

        self.play(FadeIn(hdr4), Create(ex2_box), Write(ex2_txt), run_time=1.2)
        caption = self.show_caption(
            "Now try a real Prelims question combining Percentages ('Of') and Brackets together.",
            caption,
        )
        self.wait(3.2)

        s1 = Text("Step 1 (Of):       20% of 150  =  (1/5) × 150  =  30", font_size=28, color=ACCENT_BLUE, weight="BOLD")
        s2 = Text("Step 2 (Bracket):  (48 ÷ 6) × 4  =  8 × 4  =  32", font_size=28, color=ACCENT_PURPLE, weight="BOLD")
        s3 = Text("Step 3 (Combine):  30  +  32  −  12   =   50  ✓", font_size=32, color=ACCENT_GREEN, weight="BOLD")
        steps_grp = VGroup(s1, s2, s3).arrange(DOWN, aligned_edge=LEFT, buff=0.42).move_to(DOWN * 0.25)

        self.play(Write(s1), run_time=1.1)
        caption = self.show_caption(
            "Step 1: Convert 20% straight to fraction 1/5. One-fifth of 150 is 30.",
            caption,
        )
        self.wait(3.5)

        self.play(Write(s2), run_time=1.1)
        caption = self.show_caption(
            "Step 2: Solve inside the bracket first: 48 ÷ 6 = 8, then multiply 8 × 4 = 32.",
            caption,
        )
        self.wait(3.5)

        self.play(Write(s3), run_time=1.0)
        self.play(Indicate(s3, color=ACCENT_GREEN), run_time=0.8)
        caption = self.show_caption(
            "Step 3: 30 + 32 = 62, minus 12 gives 50. Total solve time: under 15 seconds!",
            caption,
        )
        self.wait(3.5)
        self.play(FadeOut(hdr4, ex2_grp, steps_grp), run_time=0.7)

        # =====================================================================
        # PART 5: EXAM-DAY CHECKLIST & MOCK CTA (~9 sec)
        # =====================================================================
        outro_badge = Text("EXAM-DAY CHECKLIST", font_size=24, color=ACCENT_GREEN, weight="BOLD")
        r1 = Text("1. Clear Brackets ( ) and 'Of' / % first", font_size=28, color=WHITE)
        r2 = Text("2. Split at + / − and solve × , ÷ chunks in parallel", font_size=28, color=WHITE)
        r3 = Text("3. Target ≤ 45 sec/Q  •  Tap 'Take Instant Mock' below!", font_size=26, color=ACCENT_AMBER, weight="BOLD")
        outro = VGroup(outro_badge, r1, r2, r3).arrange(DOWN, buff=0.38).move_to(UP * 0.25)

        self.play(FadeIn(outro, shift=UP * 0.2), run_time=1.0)
        caption = self.show_caption(
            "Ready to test your speed? Take the instant 10-question Mastery-Gate mock right after this clip!",
            caption,
        )
        self.wait(4.5)
