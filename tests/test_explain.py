"""Test LLM routing explanation — no menus shown to user."""
import sys, os
os.chdir('jeevan-offline-services')
sys.path.insert(0, '.')
os.environ['MEDGEMMA_MODEL_PATH'] = './models/medgemma-1.5-4b-it-Q4_K_M.gguf'

from services.medgemma import get_llm
get_llm()

from services.conversation import route_module_from_emergency, llm_explain_routing

cases = [
    ("I have severe chest pain and my blood pressure is very high", {'age': 52, 'gender': 'M'}),
    ("I am 7 months pregnant and having heavy bleeding",            {'age': 26, 'gender': 'F'}),
    ("My child has been breathing very fast and chest is pulling in",{'age': 4,  'gender': 'M'}),
    ("I have loose stools 10 times today and feeling very weak",    {'age': 35, 'gender': 'M'}),
    ("I feel very tired all the time and my eyelids look pale",     {'age': 28, 'gender': 'F'}),
]

print("=== ROUTING + EXPLANATION (no menu) ===\n")
for text, info in cases:
    module_id = route_module_from_emergency(text, info)
    explanation = llm_explain_routing(text, module_id, info)
    print(f'Input:   "{text[:60]}"')
    print(f'Module:  {module_id}')
    print(f'Shown:   "{explanation}"')
    print()
