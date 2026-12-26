"""
AdaptScore Micro-Clip 1: BODMAS Order & Speed Grouping (subconcept_tag: bodmas_basics)
- Built with Manim Community Edition (MIT License — 100% copyright-safe for commercial use)
- Uses native Text/Shapes (ZERO LaTeX installation required on Windows)
"""
from manim import (
    Scene,
    Text,
    RoundedRectangle,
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

BG_DARK = "#0F172A"
CARD_BG = "#1E293B"
ACCENT_BLUE = "#38BDF8"
ACCENT_GREEN = "#10B981"
ACCENT_AMBER = "#F59E0B"
ACCENT_RED = "#EF4444"
TEXT_MUTED = "#94A3B8"


class BodmasBasicsClip(Scene):
    def construct(self):
        self.camera.background_color = BG_DARK

        # 1. Intro Header
        badge = Text("ADAPTSCORE  •  BANKING PRELIMS", font_size=22, color=ACCENT_BLUE, weight="BOLD")
        title = Text("BODMAS Parallel Chunking", font_size=48, color=WHITE, weight="BOLD")
        subtitle = Text("Solve Simplification in under 20 seconds", font_size=26, color=TEXT_MUTED)
        intro = VGroup(badge, title, subtitle).arrange(DOWN, buff=0.35)

        self.play(FadeIn(intro, shift=UP * 0.3), run_time=1.2)
        self.wait(2.5)
        self.play(FadeOut(intro, shift=UP * 0.3), run_time=0.8)

        # 2. Show Exam Problem
        q_label = Text("EXAM QUESTION", font_size=22, color=ACCENT_AMBER, weight="BOLD").to_edge(UP, buff=0.7)
        problem = Text("24 × 5  +  84 ÷ 7  −  18  =  ?", font_size=46, color=WHITE, weight="BOLD")
        box = RoundedRectangle(corner_radius=0.25, width=10.5, height=1.8, color=ACCENT_BLUE, fill_color=CARD_BG, fill_opacity=1)
        problem_group = VGroup(box, problem).move_to(UP * 1.4)

        self.play(FadeIn(q_label), Create(box), Write(problem), run_time=1.5)
        self.wait(2.0)

        # 3. Warn Against Left-to-Right Trap
        trap_text = Text("Trap: Never add before multiplying or dividing!", font_size=26, color=ACCENT_RED, weight="BOLD")
        trap_text.next_to(problem_group, DOWN, buff=0.6)
        self.play(FadeIn(trap_text), run_time=0.8)
        self.wait(2.5)
        self.play(FadeOut(trap_text), run_time=0.6)

        # 4. Step 1: Parallel Multiplication & Division Chunks
        step1_title = Text("Step 1: Split into × and ÷ chunks simultaneously", font_size=26, color=ACCENT_BLUE)
        step1_title.next_to(problem_group, DOWN, buff=0.55)

        left_chunk = VGroup(
            RoundedRectangle(corner_radius=0.2, width=4.2, height=1.4, color=ACCENT_GREEN, fill_color=CARD_BG, fill_opacity=1),
            Text("24 × 5  =  120", font_size=34, color=ACCENT_GREEN, weight="BOLD"),
        )
        right_chunk = VGroup(
            RoundedRectangle(corner_radius=0.2, width=4.2, height=1.4, color=ACCENT_GREEN, fill_color=CARD_BG, fill_opacity=1),
            Text("84 ÷ 7  =  12", font_size=34, color=ACCENT_GREEN, weight="BOLD"),
        )
        chunks = VGroup(left_chunk, right_chunk).arrange(RIGHT, buff=0.8).next_to(step1_title, DOWN, buff=0.5)

        self.play(FadeIn(step1_title), run_time=0.8)
        self.play(FadeIn(left_chunk, shift=LEFT * 0.2), FadeIn(right_chunk, shift=RIGHT * 0.2), run_time=1.2)
        self.wait(3.0)

        # 5. Step 2: Combine Fast
        step2 = Text("Step 2:  120  +  12  −  18   =   114", font_size=38, color=ACCENT_AMBER, weight="BOLD")
        step2.next_to(chunks, DOWN, buff=0.65)
        self.play(Write(step2), run_time=1.2)
        self.play(Indicate(step2, color=ACCENT_GREEN), run_time=1.0)
        self.wait(3.0)

        # 6. Closing Rule Card
        self.play(FadeOut(q_label, problem_group, step1_title, chunks, step2), run_time=0.8)
        outro = VGroup(
            Text("PRELIMS SPEED RULE", font_size=24, color=ACCENT_GREEN, weight="BOLD"),
            Text("Chunk  ×  and  ÷  first, then  +  and  −", font_size=36, color=WHITE, weight="BOLD"),
            Text("Target Speed: <= 45 sec/question  •  Ready for your Mock!", font_size=24, color=TEXT_MUTED),
        ).arrange(DOWN, buff=0.4).move_to(ORIGIN)
        self.play(FadeIn(outro, shift=UP * 0.2), run_time=1.0)
        self.wait(3.0)
