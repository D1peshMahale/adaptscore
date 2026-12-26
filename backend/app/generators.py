"""
Zero-hallucination programmatic question generators for ALL 10 AdaptScore Banking Prelims topics.
Every retake generates fresh randomized numbers/names with 100% mathematically or logically verified answers.
"""
import random
from typing import Dict, List


def _make_numeric_options(
    answer: int | float,
    spreads: List[int | float],
    is_float: bool = False,
    suffix: str = "",
) -> List[str]:
    base = round(answer, 2) if is_float else int(answer)
    vals = {base}
    for s in spreads:
        cand = round(answer + s, 2) if is_float else int(answer + s)
        if cand != base and cand >= 0:
            vals.add(cand)
    while len(vals) < 4:
        delta = random.choice([-15, -10, -5, -2, 2, 5, 10, 15, 20])
        cand = round(answer + delta, 2) if is_float else int(answer + delta)
        if cand >= 0:
            vals.add(cand)
    options = [f"{v}{suffix}" for v in list(vals)[:4]]
    random.shuffle(options)
    return options


# ---------------------------------------------------------------------------
# 1. Simplification & Approximation
# ---------------------------------------------------------------------------
def gen_simplification_bodmas() -> Dict:
    a = random.randint(12, 35)
    b = random.randint(4, 15)
    c = random.randint(15, 90)
    d = random.randint(2, 9)
    product = a * b
    quotient = random.randint(4, 14)
    div_val = d * quotient
    ans = product + quotient - c
    prompt = f"{a} × {b} + {div_val} ÷ {d} − {c} = ?"
    shortcut = (
        f"BODMAS: {a}×{b} = {product}, {div_val}÷{d} = {quotient}. "
        f"Then {product} + {quotient} − {c} = {ans}."
    )
    return {
        "subconcept_tag": "bodmas_basics",
        "difficulty": 0.35,
        "prompt_text": prompt,
        "options": _make_numeric_options(ans, [-10, 10, -2]),
        "correct_answer": str(ans),
        "shortcut_steps": shortcut,
        "template_params": {"a": a, "b": b, "c": c, "d": d, "div_val": div_val},
    }


def gen_simplification_squares() -> Dict:
    x = random.randint(14, 30)
    y = random.randint(6, x - 2)
    ans = x * x - y * y
    prompt = f"{x}² − {y}² = ?"
    shortcut = f"Use a²−b² = (a−b)(a+b): ({x}−{y})×({x}+{y}) = {x-y}×{x+y} = {ans}."
    return {
        "subconcept_tag": "squares_identities",
        "difficulty": 0.45,
        "prompt_text": prompt,
        "options": _make_numeric_options(ans, [-20, 20, 10]),
        "correct_answer": str(ans),
        "shortcut_steps": shortcut,
        "template_params": {"x": x, "y": y},
    }


# ---------------------------------------------------------------------------
# 2. Number Series (Missing & Wrong)
# ---------------------------------------------------------------------------
def gen_number_series_missing() -> Dict:
    start = random.randint(5, 25)
    step = random.randint(3, 9)
    diff_inc = random.randint(2, 5)
    seq = [start]
    curr_step = step
    for _ in range(5):
        seq.append(seq[-1] + curr_step)
        curr_step += diff_inc
    ans = seq[-1]
    display = ", ".join(str(v) for v in seq[:-1]) + ", ?"
    return {
        "subconcept_tag": "difference_series",
        "difficulty": 0.45,
        "prompt_text": f"Find the missing number: {display}",
        "options": _make_numeric_options(ans, [-diff_inc, diff_inc, step]),
        "correct_answer": str(ans),
        "shortcut_steps": f"Differences grow by +{diff_inc} each step; next jump is +{curr_step - diff_inc}, giving {ans}.",
        "template_params": {"start": start, "step": step, "diff_inc": diff_inc},
    }


def gen_number_series_wrong() -> Dict:
    start = random.randint(2, 6)
    mult = random.choice([2, 3])
    add = random.choice([1, 2, -1])
    seq = [start]
    for _ in range(5):
        seq.append(seq[-1] * mult + add)
    wrong_idx = random.choice([2, 3, 4])
    correct_val = seq[wrong_idx]
    corrupted = correct_val + random.choice([-4, -2, 2, 4])
    shown = list(seq)
    shown[wrong_idx] = corrupted
    options = [str(shown[1]), str(shown[2]), str(shown[3]), str(shown[4])]
    random.shuffle(options)
    return {
        "subconcept_tag": "wrong_number_series",
        "difficulty": 0.60,
        "prompt_text": f"Find the WRONG number in the series: {', '.join(str(v) for v in shown)}",
        "options": options,
        "correct_answer": str(corrupted),
        "shortcut_steps": f"Pattern is (previous × {mult}) + ({add}). Position {wrong_idx + 1} should be {correct_val}, not {corrupted}.",
        "template_params": {"start": start, "mult": mult, "add": add, "wrong_idx": wrong_idx},
    }


# ---------------------------------------------------------------------------
# 3. Quadratic Equations (Standard IBPS/SBI 5-option root comparison)
# ---------------------------------------------------------------------------
def _format_quadratic(var: str, r1: int, r2: int) -> str:
    b = -(r1 + r2)
    c = r1 * r2
    parts = [f"{var}²"]
    if b > 0:
        parts.append(f"+ {b}{var}")
    elif b < 0:
        parts.append(f"− {abs(b)}{var}")
    if c > 0:
        parts.append(f"+ {c}")
    elif c < 0:
        parts.append(f"− {abs(c)}")
    return " ".join(parts) + " = 0"


def gen_quadratic_comparison() -> Dict:
    roots_pool = [i for i in range(-12, 13) if i != 0]
    r1, r2 = random.choice(roots_pool), random.choice(roots_pool)
    s1, s2 = random.choice(roots_pool), random.choice(roots_pool)

    min_x, max_x = min(r1, r2), max(r1, r2)
    min_y, max_y = min(s1, s2), max(s1, s2)

    if min_x > max_y:
        ans = "x > y"
    elif max_x < min_y:
        ans = "x < y"
    elif min_x >= max_y:
        ans = "x ≥ y"
    elif max_x <= min_y:
        ans = "x ≤ y"
    else:
        ans = "x = y or No relation"

    eq1 = _format_quadratic("x", r1, r2)
    eq2 = _format_quadratic("y", s1, s2)
    options = ["x > y", "x < y", "x ≥ y", "x ≤ y", "x = y or No relation"]
    return {
        "subconcept_tag": "root_comparison",
        "difficulty": 0.50,
        "prompt_text": f"Solve and compare:\nI. {eq1}\nII. {eq2}",
        "options": options,
        "correct_answer": ans,
        "shortcut_steps": f"Roots of x: ({r1}, {r2}) | Roots of y: ({s1}, {s2}). Comparing all pairs gives: {ans}.",
        "template_params": {"r1": r1, "r2": r2, "s1": s1, "s2": s2},
    }


# ---------------------------------------------------------------------------
# 4. Percentages & Ratio
# ---------------------------------------------------------------------------
def gen_percentage_basic() -> Dict:
    pct = random.choice([12.5, 15, 20, 25, 30, 35, 40, 45, 60, 75])
    base = random.choice([160, 200, 240, 320, 400, 480, 600, 800])
    ans = int(pct * base / 100)
    prompt = f"What is {pct}% of {base}?"
    shortcut = f"Convert {pct}% to fraction/decimal × {base} = {ans}."
    return {
        "subconcept_tag": "fraction_to_percent",
        "difficulty": 0.35,
        "prompt_text": prompt,
        "options": _make_numeric_options(ans, [-16, 16, 20]),
        "correct_answer": str(ans),
        "shortcut_steps": shortcut,
        "template_params": {"pct": pct, "base": base},
    }


def gen_ratio_share() -> Dict:
    a = random.randint(2, 7)
    b = random.randint(2, 7)
    while a == b:
        b = random.randint(2, 7)
    unit = random.choice([50, 100, 150, 200, 250])
    total = (a + b) * unit
    ans = a * unit
    prompt = f"₹{total} is divided between A and B in the ratio {a}:{b}. What is A's share (₹)?"
    shortcut = f"Total parts = {a}+{b} = {a+b}. 1 part = {total}÷{a+b} = {unit}. A's share = {a}×{unit} = {ans}."
    return {
        "subconcept_tag": "ratio_distribution",
        "difficulty": 0.40,
        "prompt_text": prompt,
        "options": _make_numeric_options(ans, [-unit, unit, 2 * unit]),
        "correct_answer": str(ans),
        "shortcut_steps": shortcut,
        "template_params": {"a": a, "b": b, "unit": unit},
    }


# ---------------------------------------------------------------------------
# 5. Profit, Loss & Discount
# ---------------------------------------------------------------------------
def gen_profit_loss() -> Dict:
    cp = random.choice([400, 500, 600, 800, 1000, 1200, 1500])
    profit_pct = random.choice([10, 15, 20, 25, 30])
    sp = int(cp * (100 + profit_pct) / 100)
    prompt = f"An article bought for ₹{cp} is sold at a {profit_pct}% profit. Find the selling price (₹)."
    shortcut = f"SP = CP × (1 + {profit_pct}/100) = {cp} + {int(cp * profit_pct / 100)} = {sp}."
    return {
        "subconcept_tag": "cp_sp_profit",
        "difficulty": 0.45,
        "prompt_text": prompt,
        "options": _make_numeric_options(sp, [-50, 50, 25]),
        "correct_answer": str(sp),
        "shortcut_steps": shortcut,
        "template_params": {"cp": cp, "profit_pct": profit_pct},
    }


def gen_discount_trap() -> Dict:
    mp = random.choice([500, 800, 1000, 1200, 1500, 2000])
    disc = random.choice([10, 15, 20, 25])
    sp = mp * (100 - disc) // 100
    prompt = f"A shopkeeper marks an item at ₹{mp} and offers a {disc}% discount. Find the selling price (₹)."
    shortcut = f"Discount is always on Marked Price: {disc}% of {mp} = {mp * disc // 100}. SP = {mp} − {mp * disc // 100} = {sp}."
    return {
        "subconcept_tag": "discount_trap",
        "difficulty": 0.50,
        "prompt_text": prompt,
        "options": _make_numeric_options(sp, [-40, 40, 80]),
        "correct_answer": str(sp),
        "shortcut_steps": shortcut,
        "template_params": {"mp": mp, "disc": disc},
    }


# ---------------------------------------------------------------------------
# 6. Simple & Compound Interest
# ---------------------------------------------------------------------------
def gen_si_basic() -> Dict:
    p = random.choice([2000, 2500, 4000, 5000, 6000, 8000])
    r = random.choice([6, 8, 10, 12, 15])
    t = random.choice([2, 3, 4, 5])
    ans = p * r * t // 100
    prompt = f"Find the Simple Interest (₹) on ₹{p} at {r}% per annum for {t} years."
    shortcut = f"SI = (P×R×T)/100 = ({p}×{r}×{t})/100 = {ans}."
    return {
        "subconcept_tag": "si_basics",
        "difficulty": 0.40,
        "prompt_text": prompt,
        "options": _make_numeric_options(ans, [-100, 100, 200]),
        "correct_answer": str(ans),
        "shortcut_steps": shortcut,
        "template_params": {"p": p, "r": r, "t": t},
    }


def gen_ci_si_diff() -> Dict:
    p = random.choice([4000, 8000, 10000, 12000, 16000, 20000])
    r = random.choice([5, 10, 15, 20])
    ans = p * r * r // 10000
    prompt = f"Find the difference between Compound Interest and Simple Interest (₹) on ₹{p} at {r}% p.a. for 2 years."
    shortcut = f"2-year CI − SI shortcut = P × (R/100)² = {p} × ({r}/100)² = {ans}."
    return {
        "subconcept_tag": "ci_si_diff",
        "difficulty": 0.55,
        "prompt_text": prompt,
        "options": _make_numeric_options(ans, [-20, 20, 40]),
        "correct_answer": str(ans),
        "shortcut_steps": shortcut,
        "template_params": {"p": p, "r": r},
    }


# ---------------------------------------------------------------------------
# 7. Data Interpretation (DI — Table)
# ---------------------------------------------------------------------------
def gen_di_table() -> Dict:
    branches = ["Branch A", "Branch B", "Branch C", "Branch D"]
    loans = [random.choice([120, 160, 200, 240, 280, 320]) for _ in range(4)]
    table_lines = [f"{b}: {v}" for b, v in zip(branches, loans)]
    table_str = " | ".join(table_lines)

    q_type = random.choice(["average", "pct_diff"])
    if q_type == "average":
        ans = sum(loans) // 4
        prompt = f"Loans approved across 4 bank branches:\n{table_str}\nFind the average number of loans approved per branch."
        shortcut = f"Sum = {sum(loans)}. Average = {sum(loans)} ÷ 4 = {ans}."
        tag = "di_average"
        opts = _make_numeric_options(ans, [-10, 10, 20])
        ans_str = str(ans)
    else:
        base = random.choice([100, 160, 200, 250])
        pct = random.choice([20, 25, 40, 50])
        loans[0] = base
        loans[1] = base * (100 + pct) // 100
        table_str = " | ".join(f"{b}: {v}" for b, v in zip(branches, loans))
        prompt = f"Loans approved across 4 bank branches:\n{table_str}\nBy what percent are Branch B loans MORE than Branch A loans?"
        shortcut = f"Difference = {loans[1]} − {loans[0]} = {loans[1] - loans[0]}. % more = ({loans[1] - loans[0]}/{loans[0]}) × 100 = {pct}%."
        tag = "di_percent"
        opts = _make_numeric_options(pct, [-5, 5, 10], suffix="%")
        ans_str = f"{pct}%"

    return {
        "subconcept_tag": tag,
        "difficulty": 0.55,
        "prompt_text": prompt,
        "options": opts,
        "correct_answer": ans_str,
        "shortcut_steps": shortcut,
        "template_params": {"loans": loans, "q_type": q_type},
    }


# ---------------------------------------------------------------------------
# 8. Inequalities & Syllogism
# ---------------------------------------------------------------------------
def _eval_banking_inequality(ops: List[str], rel: str) -> bool:
    if rel == ">":
        return set(ops).issubset({">", "≥", "="}) and ">" in ops
    if rel == "≥":
        return set(ops).issubset({"≥", "="}) and "≥" in ops
    if rel == "<":
        return set(ops).issubset({"<", "≤", "="}) and "<" in ops
    if rel == "≤":
        return set(ops).issubset({"≤", "="}) and "≤" in ops
    return False


def gen_inequality_direct() -> Dict:
    vars_list = random.sample(["A", "B", "C", "D", "E", "P", "Q", "R", "S", "T"], 5)
    ops = [random.choice([">", "≥", "=", "<", "≤"]) for _ in range(4)]
    statement = " ".join(f"{vars_list[i]} {ops[i]}" for i in range(4)) + f" {vars_list[4]}"

    c1_i, c1_j = 0, random.choice([2, 3, 4])
    c2_i, c2_j = 1, random.choice([3, 4])
    r1 = random.choice([">", "≥", "<"])
    r2 = random.choice([">", "≤", "<"])

    t1 = _eval_banking_inequality(ops[c1_i:c1_j], r1)
    t2 = _eval_banking_inequality(ops[c2_i:c2_j], r2)

    if t1 and t2:
        ans = "Both I and II follow"
    elif t1:
        ans = "Only I follows"
    elif t2:
        ans = "Only II follows"
    else:
        ans = "Neither I nor II follows"

    options = [
        "Only I follows",
        "Only II follows",
        "Both I and II follow",
        "Neither I nor II follows",
    ]
    prompt = (
        f"Statement: {statement}\n"
        f"Conclusion I: {vars_list[c1_i]} {r1} {vars_list[c1_j]}\n"
        f"Conclusion II: {vars_list[c2_i]} {r2} {vars_list[c2_j]}"
    )
    shortcut = f"Check signs between endpoints: I ({ops[c1_i:c1_j]}) -> {t1}; II ({ops[c2_i:c2_j]}) -> {t2}. Answer: {ans}."
    return {
        "subconcept_tag": "direct_inequality",
        "difficulty": 0.45,
        "prompt_text": prompt,
        "options": options,
        "correct_answer": ans,
        "shortcut_steps": shortcut,
        "template_params": {"vars": vars_list, "ops": ops},
    }


def gen_syllogism_basic() -> Dict:
    a, b, c = random.sample(["Banks", "Branches", "Desks", "Files", "Ledgers", "Cards", "Vaults"], 3)
    pattern = random.choice(["all_all", "all_no", "some_all"])

    if pattern == "all_all":
        stmt = f"Statements:\n1. All {a} are {b}.\n2. All {b} are {c}."
        c1, c2 = f"All {a} are {c}.", f"Some {c} are {a}."
        ans = "Both I and II follow"
        shortcut = f"Venn nesting: {a} inside {b} inside {c} -> All {a} are {c} AND Some {c} are {a} both follow."
    elif pattern == "all_no":
        stmt = f"Statements:\n1. All {a} are {b}.\n2. No {b} is {c}."
        c1, c2 = f"No {a} is {c}.", f"Some {c} are {a}."
        ans = "Only I follows"
        shortcut = f"Since {a} is completely inside {b} and {b} never touches {c}, No {a} is {c} is definitely true."
    else:
        stmt = f"Statements:\n1. Some {a} are {b}.\n2. All {b} are {c}."
        c1, c2 = f"Some {a} are {c}.", f"All {a} are {c}."
        ans = "Only I follows"
        shortcut = f"The overlap between {a} and {b} lies inside {c}, so Some {a} are {c} follows, but All {a} are {c} is not guaranteed."

    options = [
        "Only I follows",
        "Only II follows",
        "Both I and II follow",
        "Neither I nor II follows",
    ]
    return {
        "subconcept_tag": "syllogism_venn",
        "difficulty": 0.50,
        "prompt_text": f"{stmt}\nConclusion I: {c1}\nConclusion II: {c2}",
        "options": options,
        "correct_answer": ans,
        "shortcut_steps": shortcut,
        "template_params": {"a": a, "b": b, "c": c, "pattern": pattern},
    }


# ---------------------------------------------------------------------------
# 9. Seating Arrangement (Linear & Circular — 100% Uniquely Solvable)
# ---------------------------------------------------------------------------
def gen_linear_seating() -> Dict:
    people = ["A", "B", "C", "D", "E", "F"]
    order = random.sample(people, 6)
    clues = [
        f"{order[0]} sits at the extreme left end.",
        f"{order[2]} sits second to the right of {order[0]}.",
        f"{order[1]} sits immediately between {order[0]} and {order[2]}.",
        f"{order[5]} sits at the extreme right end.",
        f"{order[4]} sits immediately to the left of {order[5]}.",
    ]
    random.shuffle(clues)

    q_choice = random.choice(["left_of_end", "right_of_mid"])
    if q_choice == "left_of_end":
        question = f"Who sits second to the left of {order[5]}?"
        ans = order[3]
    else:
        question = f"Who sits immediately to the right of {order[2]}?"
        ans = order[3]

    distractors = [p for p in order if p != ans]
    options = [ans] + random.sample(distractors, 3)
    random.shuffle(options)

    prompt = (
        "Six people A, B, C, D, E, and F sit in a straight line facing North:\n"
        + "\n".join(f"• {c}" for c in clues)
        + f"\n\n{question}"
    )
    shortcut = f"Left-to-right arrangement: {' - '.join(order)}. Therefore the answer is {ans}."
    return {
        "subconcept_tag": "linear_seating",
        "difficulty": 0.60,
        "prompt_text": prompt,
        "options": options,
        "correct_answer": ans,
        "shortcut_steps": shortcut,
        "template_params": {"order": order, "q_choice": q_choice},
    }


def gen_circular_seating() -> Dict:
    people = ["P", "Q", "R", "S", "T", "U"]
    c = random.sample(people, 6)  # index +1 = immediate right (facing center)
    clues = [
        f"{c[1]} sits immediately to the right of {c[0]}.",
        f"{c[3]} sits directly opposite {c[0]}.",
        f"{c[2]} sits immediately between {c[1]} and {c[3]}.",
        f"{c[4]} sits immediately to the right of {c[3]}.",
    ]
    random.shuffle(clues)

    q_choice = random.choice(["opposite", "left_of_zero"])
    if q_choice == "opposite":
        question = f"Who sits directly opposite {c[1]}?"
        ans = c[4]
    else:
        question = f"Who sits immediately to the left of {c[0]}?"
        ans = c[5]

    distractors = [p for p in c if p != ans]
    options = [ans] + random.sample(distractors, 3)
    random.shuffle(options)

    prompt = (
        "Six friends P, Q, R, S, T, and U sit around a circular table facing the center:\n"
        + "\n".join(f"• {cl}" for cl in clues)
        + f"\n\n{question}"
    )
    shortcut = f"Going right (anti-clockwise): {' -> '.join(c)}. Answer: {ans}."
    return {
        "subconcept_tag": "circular_seating",
        "difficulty": 0.65,
        "prompt_text": prompt,
        "options": options,
        "correct_answer": ans,
        "shortcut_steps": shortcut,
        "template_params": {"circle": c, "q_choice": q_choice},
    }


# ---------------------------------------------------------------------------
# 10. Floor & Box Puzzles (6-Floor Uniquely Solvable)
# ---------------------------------------------------------------------------
def gen_floor_puzzle() -> Dict:
    people = ["Amit", "Bina", "Chetan", "Diya", "Esha", "Farhan"]
    f = random.sample(people, 6)  # f[0] = Floor 1 ... f[5] = Floor 6
    clues = [
        f"{f[0]} lives on the ground floor (Floor 1).",
        f"There are exactly two floors between {f[0]} and {f[3]}.",
        f"{f[4]} lives immediately above {f[3]}.",
        f"{f[2]} lives immediately below {f[3]}.",
        f"{f[5]} lives on the top floor (Floor 6).",
    ]
    random.shuffle(clues)

    question = "Who lives on Floor 2?"
    ans = f[1]
    distractors = [p for p in f if p != ans]
    options = [ans] + random.sample(distractors, 3)
    random.shuffle(options)

    prompt = (
        "Six people live on Floors 1 to 6 of a building (Floor 1 is the ground floor):\n"
        + "\n".join(f"• {cl}" for cl in clues)
        + f"\n\n{question}"
    )
    order_top_down = " | ".join(f"F{i+1}:{f[i]}" for i in range(5, -1, -1))
    shortcut = f"Fixed floors: {order_top_down}. Only {ans} remains for Floor 2."
    return {
        "subconcept_tag": "floor_puzzle",
        "difficulty": 0.65,
        "prompt_text": prompt,
        "options": options,
        "correct_answer": ans,
        "shortcut_steps": shortcut,
        "template_params": {"floors": f},
    }


# ---------------------------------------------------------------------------
# Registry mapping ALL 10 AdaptScore starter topics
# ---------------------------------------------------------------------------
GENERATORS_BY_SLUG = {
    "simplification-approximation": [gen_simplification_bodmas, gen_simplification_squares],
    "number-series": [gen_number_series_missing, gen_number_series_wrong],
    "quadratic-equations": [gen_quadratic_comparison],
    "percentages-ratio": [gen_percentage_basic, gen_ratio_share],
    "profit-loss-discount": [gen_profit_loss, gen_discount_trap],
    "simple-compound-interest": [gen_si_basic, gen_ci_si_diff],
    "data-interpretation": [gen_di_table],
    "inequalities-syllogism": [gen_inequality_direct, gen_syllogism_basic],
    "seating-arrangement": [gen_linear_seating, gen_circular_seating],
    "floor-box-puzzles": [gen_floor_puzzle],
}


def generate_fresh_questions(topic_slug: str, count: int) -> List[Dict]:
    funcs = GENERATORS_BY_SLUG.get(topic_slug)
    if not funcs:
        return []
    return [random.choice(funcs)() for _ in range(count)]
