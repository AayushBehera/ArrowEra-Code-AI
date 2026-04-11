import os
import sys

# make sure src is on path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), os.pardir, 'src')))

from llm_ai_coder.core.run_model import main


def test_run_model_prints(capsys):
    main()
    captured = capsys.readouterr()
    assert "Prompt:" in captured.out
    assert "Generated:" in captured.out
