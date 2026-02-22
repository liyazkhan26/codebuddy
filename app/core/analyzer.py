import ast


def analyze_code(code: str):
    try:
        tree = ast.parse(code)
    except SyntaxError as e:
        return {
            "syntax_error": str(e),
            "nested_loops": 0,
            "function_count": 0,
            "recursion_detected": False,
            "while_loops": 0,
            "possible_infinite_loop": False
        }

    nested_loops = 0
    function_count = 0
    recursion_detected = False
    while_loops = 0
    possible_infinite_loop = False

    functions = set()

    for node in ast.walk(tree):

        # Count functions
        if isinstance(node, ast.FunctionDef):
            function_count += 1
            functions.add(node.name)

        # Count nested loops
        if isinstance(node, (ast.For, ast.While)):
            for child in ast.walk(node):
                if isinstance(child, (ast.For, ast.While)) and child != node:
                    nested_loops += 1

        # Count while loops
        if isinstance(node, ast.While):
            while_loops += 1

            # Detect possible infinite loop
            if isinstance(node.test, ast.Constant) and node.test.value == True:
                possible_infinite_loop = True

    # Detect recursion
    for node in ast.walk(tree):
        if isinstance(node, ast.Call):
            if isinstance(node.func, ast.Name) and node.func.id in functions:
                recursion_detected = True

    return {
        "syntax_error": None,
        "nested_loops": nested_loops,
        "function_count": function_count,
        "recursion_detected": recursion_detected,
        "while_loops": while_loops,
        "possible_infinite_loop": possible_infinite_loop
    }