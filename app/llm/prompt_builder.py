def build_prompt(problem_title, problem_description, user_code, analysis, complexity, execution):

    # =========================
    # SOLVE MODE
    # =========================
    if user_code.strip() == "":
        return f"""
You are CodeBuddy — expert competitive programmer.

PROBLEM TITLE:
{problem_title}

PROBLEM DESCRIPTION:
{problem_description if problem_description.strip() != "" else "Assume standard LeetCode version."}

Return response in this EXACT format:

EXPLANATION:
...

PYTHON_SOLUTION:
def function(...):
    ...

TEST_CASES:
Input: ...
Output: ...

Input: ...
Output: ...

COMPLEXITY:
Time:
Space:
"""

    # =========================
    # DEBUG MODE
    # =========================
    else:
        return f"""
You are CodeBuddy — expert LeetCode mentor.

PROBLEM TITLE:
{problem_title}

PROBLEM DESCRIPTION:
{problem_description}

USER CODE:
{user_code}

STATIC ANALYSIS:
{analysis}

ESTIMATED COMPLEXITY:
{complexity}

EXECUTION RESULT:
{execution}

TASK:
1. Explain the problem.
2. Explain mistakes in user code.
3. Provide corrected solution.
4. Provide optimized solution.
5. Explain time and space complexity.
"""