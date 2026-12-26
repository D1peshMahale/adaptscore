"""
AdaptScore Micro-Clip 2: Squares & a²−b² Mental Shortcut (subconcept_tag: squares_identities)
- Built with Manim Community Edition (MIT License — 100% copyright-safe)
- Zero LaTeX dependency (native Text + Shapes)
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
    ORIGIN,
    WHITE,
)

BG_DARK = "#0F172A"
CARD_BG = "#1E293B"
ACCENT_BLUE = "#38BDF8"
ACCENT_GREEN = "#10B981"
ACCENT_AMBER = "#F59E0B"
TEXT_MUTED = "#94A3B8"


class SquaresShortcutClip(Scene):
    def construct(self):
        self.camera.background_color = BG_DARK

        intro = VGroup(
            Text("ADAPTSCORE  •  SPEED SHORTCUT", font_size=22, color=ACCENT_BLUE, weight="BOLD"),
            Text("The a² − b² Two-Second Trick", font_size=46, color=WHITE, weight="BOLD"),
            Text("Skip heavy squaring in IBPS & SBI Prelims", font_size=26, color=TEXT_MUTED),
        ).arrange(DOWN, buff=0.35)
        self.play(FadeIn(intro, shift=UP * 0.3), run_time=1.2)
        self.wait(2.5)
        self.play(FadeOut(intro), run_time=0.8)

        # Problem card
        box = RoundedRectangle(corner_radius=0.25, width=8.5, height=1.6, color=ACCENT_BLUE, fill_color=CARD_BG, fill_opacity=1)
        prob = Text("27²  −  13²  =  ?", font_size=48, color=WHITE, weight="BOLD")
        prob_grp = VGroup(box, prob).move_to(UP * 1.8)
        self.play(Create(box), Write(prob), run_time=1.2)
        self.wait(2.0)

        # Formula
        formula = Text("Formula:   a² − b²  =  (a − b) × (a + b)", font_size=34, color=ACCENT_AMBER, weight="BOLD")
        formula.next_to(prob_grp, DOWN, buff=0.6)
        self.play(FadeIn(formula), run_time=0.9)
        self.wait(2.0)

        # Apply
        step1 = Text("=  (27 − 13)  ×  (27 + 13)", font_size=36, color=WHITE)
        step2 = Text("=  14  ×  40", font_size=40, color=ACCENT_BLUE, weight="BOLD")
        step3 = Text("=  560", font_size=50, color=ACCENT_GREEN, weight="BOLD")
        steps = VGroup(step1, step2, step3).arrange(DOWN, buff=0.4).next_to(formula, DOWN, buff=0.55)

        self.play(Write(step1), run_time=1.0)
        self.wait(1.5)
        self.play(Write(step2), run_time=0.9)
        self.wait(1.5)
        self.play(Write(step3), run_time=0.9)
        self.play(Indicate(step3, color=ACCENT_AMBER), run_time=1.0)
        self.wait(3.0)

        self.play(FadeOut(prob_grp, formula, steps), run_time=0.8)
        outro = VGroup(
            Text("ZERO ROUGH WORK NEEDED", font_size=24, color=ACCENT_GREEN, weight="BOLD"),
            Text("Subtract once, add once, multiply!", font_size=36, color=WHITE, weight="BOLD"),
            Text("Now retake your fresh randomized mock.", font_size=24, color=TEXT_MUTED),
        ).arrange(DOWN, buff=0.4).move_to(ORIGIN)
        self.play(FadeIn(outro), run_time=1.0)
        self.wait(2.5)
