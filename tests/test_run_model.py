import os
import sys
from unittest.mock import patch, MagicMock

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), os.pardir, "src")))


def test_run_model_prints(capsys):
    with patch("llm_ai_coder.core.modeling_llama_complete.AutoTokenizer.from_pretrained") as mock_tokenizer, \
         patch("llm_ai_coder.core.modeling_llama_complete.AutoModelForCausalLM.from_pretrained") as mock_model:
        mock_tokenizer_instance = MagicMock()
        mock_tokenizer_instance.pad_token = None
        mock_tokenizer_instance.eos_token = "<eos>"
        mock_tokenizer_instance.pad_token_id = 0
        mock_tokenizer_instance.decode.return_value = "mocked output"
        mock_tokenizer.return_value = mock_tokenizer_instance

        mock_model_instance = MagicMock()
        mock_model_instance.generate.return_value = [[1, 2, 3]]
        mock_model.return_value = mock_model_instance

        from llm_ai_coder.core.run_model import main

        main()

    captured = capsys.readouterr()
    assert "Prompt:" in captured.out
    assert "Generated:" in captured.out
