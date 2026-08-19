import json
import tempfile
from scripts.extractors.parse_exam import parse_exam, ExportSchema

def test_parse_exam_schema():
    result = parse_exam("dummy.pdf")
    
    assert isinstance(result, ExportSchema)
    assert result.concurso.banca == "Cesgranrio"
    assert len(result.questoes) > 0
    assert len(result.questoes[0].opcoes) == 5
    
    # Verify exactly one correct option
    correct_count = sum(1 for opt in result.questoes[0].opcoes if opt.is_correta)
    assert correct_count == 1