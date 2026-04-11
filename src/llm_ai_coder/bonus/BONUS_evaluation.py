"""Evaluation routines for bonus metrics."""

def compute_accuracy(predictions, targets):
    if not targets:
        return 0.0
    return sum(p == t for p, t in zip(predictions, targets)) / len(targets)
