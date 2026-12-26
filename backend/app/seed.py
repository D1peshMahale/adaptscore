"""Seed all 10 AdaptScore Banking Prelims topics, prerequisite graph, matched micro-clips, and starter questions."""
from .database import Base, engine, SessionLocal
from .models import Topic, ContentAsset, Question
from .generators import generate_fresh_questions

STARTER_TOPICS = [
    # Quant (Speed -> Concepts -> DI)
    ("simplification-approximation", "Simplification & Approximation", "Quant", 1, None, 45,
     "BODMAS, squares/cubes, and fraction-to-percentage speed shortcuts."),
    ("number-series", "Number Series", "Quant", 2, "simplification-approximation", 45,
     "Missing and wrong number series pattern recognition."),
    ("quadratic-equations", "Quadratic Equations", "Quant", 3, "simplification-approximation", 45,
     "Fast sign-table and root comparison shortcuts."),
    ("percentages-ratio", "Percentages & Ratio", "Quant", 4, "simplification-approximation", 60,
     "Core foundation for all word problems and Data Interpretation."),
    ("profit-loss-discount", "Profit, Loss & Discount", "Quant", 5, "percentages-ratio", 60,
     "CP/SP, Marked Price, discount traps, and successive percentages."),
    ("simple-compound-interest", "Simple & Compound Interest", "Quant", 6, "percentages-ratio", 60,
     "Effective rate shortcuts and 2-year SI-CI difference formulas."),
    ("data-interpretation", "Data Interpretation (DI)", "Quant", 7, "percentages-ratio", 36,
     "Tables, Bar & Pie charts (~3 min per 5-question set = 36s/Q)."),
    # Reasoning (Quick Marks -> Puzzles)
    ("inequalities-syllogism", "Inequalities & Syllogism", "Reasoning", 8, None, 35,
     "Quick-scoring Prelims cutoff boosters using Venn & symbol logic."),
    ("seating-arrangement", "Seating Arrangement", "Reasoning", 9, "inequalities-syllogism", 36,
     "Linear and circular seating puzzles (~3 min per 5-question set)."),
    ("floor-box-puzzles", "Floor & Box Puzzles", "Reasoning", 10, "seating-arrangement", 36,
     "Multi-variable floor and box arrangement puzzles (~3 min per 5-Q set)."),
]

# Every subconcept_tag matches generators.py so 2nd-visit remediation plays the exact 90s-2m fix clip
SAMPLE_CLIPS = {
    "simplification-approximation": [
        (2, "bodmas_basics", 1, "BODMAS Order & Speed Grouping", 90,
         "Solve Brackets -> Orders -> Division/Multiplication -> Addition/Subtraction in parallel chunks."),
        (2, "squares_identities", 2, "Squares & a²−b² Mental Shortcut", 105,
         "Use (a−b)(a+b) to convert hard square subtractions into instant 2-second multiplications."),
        (1, "bodmas_basics", 1, "Level-1 Basics: Slow BODMAS Walkthrough", 120,
         "Step-by-step slow breakdown showing why dividing before adding avoids wrong answers."),
    ],
    "number-series": [
        (2, "difference_series", 1, "Double-Difference Series Detection", 95,
         "When first differences aren't constant, check the second difference immediately."),
        (2, "wrong_number_series", 2, "Spotting the Wrong Term Fast", 110,
         "Check ×2/×3 + k patterns from the left; one bad term breaks two adjacent jumps."),
    ],
    "quadratic-equations": [
        (2, "root_comparison", 1, "Sign-Table & Fast Root Comparison", 100,
         "Use the sign table to read root signs before factoring, then compare both roots of x against both of y."),
    ],
    "percentages-ratio": [
        (2, "fraction_to_percent", 1, "Fraction-to-Percentage Table Tricks", 95,
         "Memorize 1/2 through 1/16 to calculate banking percentages mentally in seconds."),
        (2, "ratio_distribution", 2, "Unitary Ratio Split Shortcut", 90,
         "Sum the ratio parts first, divide the total once to get 1 unit, then multiply."),
    ],
    "profit-loss-discount": [
        (2, "cp_sp_profit", 1, "CP, SP & Profit % Core Rule", 90,
         "Profit or Loss % is always calculated on Cost Price unless stated otherwise."),
        (2, "discount_trap", 2, "Marked Price & Discount Trap Fix", 100,
         "Discount is always applied on Marked Price (MP), never on Cost Price (CP)."),
    ],
    "simple-compound-interest": [
        (2, "si_basics", 1, "Simple Interest Mental Rate×Time Trick", 90,
         "Multiply Rate × Time first to get total %, then apply directly to Principal."),
        (2, "ci_si_diff", 2, "2-Year CI − SI Formula Shortcut", 95,
         "Skip full CI calculation: 2-year difference is always P × (R/100)²."),
    ],
    "data-interpretation": [
        (2, "di_average", 1, "Fast Table Averages (Assumed Mean)", 95,
         "Pick a round middle number and average only the deviations to cut calculation time."),
        (2, "di_percent", 2, "DI Percentage More / Less Trap", 100,
         "Always put the value after the word 'than' in the denominator."),
    ],
    "inequalities-syllogism": [
        (2, "direct_inequality", 1, "Open-Gate / Closed-Gate Inequality Rule", 90,
         "If opposite signs (> and <) appear between two letters, no definite relation holds."),
        (2, "syllogism_venn", 2, "Minimum-Overlap Venn Diagrams", 105,
         "Draw the cleanest minimum-overlap diagram; a conclusion is true only if it holds in ALL valid cases."),
    ],
    "seating-arrangement": [
        (2, "linear_seating", 1, "Linear North-Facing Anchor Method", 110,
         "Start with extreme-end anchors first, then lock fixed-gap pairs before filling remaining seats."),
        (2, "circular_seating", 2, "Circular Facing-Center Right/Left Map", 115,
         "Facing center: Right is anti-clockwise, Left is clockwise; place opposite pairs across diameters first."),
    ],
    "floor-box-puzzles": [
        (2, "floor_puzzle", 1, "6-Floor Grid & Fixed-Gap Elimination", 115,
         "Number floors 6 down to 1, lock ground/top anchors first, and place 'between' gaps immediately."),
    ],
}


VIDEO_URL_BY_TAG = {
    "bodmas_basics": "/videos/bodmas_basics.mp4",
    "squares_identities": "/videos/squares_identities.mp4",
}


def sync_video_urls():
    """Ensure rendered Manim MP4 URLs are linked on existing seeded clips."""
    db = SessionLocal()
    try:
        updated = False
        for tag, rel_url in VIDEO_URL_BY_TAG.items():
            rows = (
                db.query(ContentAsset)
                .filter(ContentAsset.subconcept_tag == tag, ContentAsset.video_url.is_(None))
                .all()
            )
            for row in rows:
                row.video_url = rel_url
                updated = True
        if updated:
            db.commit()
    finally:
        db.close()


def run_seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        slug_to_id = {}
        for slug, name, section, order_idx, prereq_slug, target_sec, desc in STARTER_TOPICS:
            topic = db.query(Topic).filter(Topic.slug == slug).first()
            if not topic:
                topic = Topic(
                    slug=slug,
                    name=name,
                    section=section,
                    order_index=order_idx,
                    prerequisite_topic_id=slug_to_id.get(prereq_slug) if prereq_slug else None,
                    target_sec_per_q=target_sec,
                    description=desc,
                )
                db.add(topic)
                db.flush()
            slug_to_id[slug] = topic.id

            # Seed matched modular micro-clips if none exist
            if not topic.content_assets:
                for depth, tag, clip_order, title, dur, text in SAMPLE_CLIPS.get(slug, []):
                    db.add(ContentAsset(
                        topic_id=topic.id,
                        depth_level=depth,
                        subconcept_tag=tag,
                        clip_order=clip_order,
                        title=title,
                        duration_sec=dur,
                        video_url=VIDEO_URL_BY_TAG.get(tag),
                        explanation_text=text,
                        qa_status="approved",
                    ))

            # Seed initial fresh question bank for every topic
            if not topic.questions:
                generated = generate_fresh_questions(slug, 10)
                for q in generated:
                    db.add(Question(
                        topic_id=topic.id,
                        subconcept_tag=q["subconcept_tag"],
                        difficulty=q["difficulty"],
                        prompt_text=q["prompt_text"],
                        options_json=q["options"],
                        correct_answer=q["correct_answer"],
                        shortcut_steps=q["shortcut_steps"],
                        template_params=q["template_params"],
                        qa_status="approved",
                    ))

        db.commit()
        print("AdaptScore Step 2 seed complete: all 10 Banking Prelims topics, clips & generators ready.")
    finally:
        db.close()


if __name__ == "__main__":
    run_seed()
