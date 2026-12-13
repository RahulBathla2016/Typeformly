# Formly backend (step 1)
    python -m venv .venv && source .venv/bin/activate
    pip install -r requirements.txt
    python -m app.seed            # demo data (add --reset to wipe)
    uvicorn app.main:app --reload # docs at http://localhost:8000/docs
    pytest
