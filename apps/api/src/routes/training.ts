import { Router } from "express";

export const trainingRouter = Router();

trainingRouter.get("/api/training/stats", (req, res) => {
  res.json({
    total_training_samples: 142,
    curated_samples: 98,
    total_analyses: 320,
    total_inputs: 512,
    average_clarity_score: 0.86,
  });
});

trainingRouter.get("/api/training/dataset", (req, res) => {
  const curatedOnly = req.query.curated_only === "true";
  const dataset = [
    {
      input_text: "Refactor API routing for high-throughput concurrency.",
      quality_score: 0.94,
      is_curated: true,
      created_at: new Date().toISOString(),
    },
    {
      input_text: "Analyze error stack traces from database connection pool timeout.",
      quality_score: 0.89,
      is_curated: true,
      created_at: new Date().toISOString(),
    },
    {
      input_text: "Verify CORS headers across dev and production containers.",
      quality_score: 0.78,
      is_curated: false,
      created_at: new Date().toISOString(),
    },
  ];
  res.json(curatedOnly ? dataset.filter((d) => d.is_curated) : dataset);
});

trainingRouter.post("/api/training/prepare", (req, res) => {
  const { min_quality = 0.7 } = req.body || {};
  res.json({
    count: 2,
    min_quality,
    data: [
      {
        quality: 0.94,
        input: "Refactor API routing for high-throughput concurrency.",
        output: { action: "optimize_router", priority: "high" },
      },
      {
        quality: 0.89,
        input: "Analyze error stack traces from database connection pool timeout.",
        output: { action: "diagnose_db_pool", priority: "critical" },
      },
    ],
  });
});

trainingRouter.post("/api/training/simulate", (req, res) => {
  res.json({
    ready_for_training: true,
    steps: [
      { name: "Data Ingestion", status: "success", detail: "Parsed 142 records from storage" },
      { name: "Quality Filtering", status: "success", detail: "Filtered records using threshold 0.7" },
      { name: "Tokenization & Formatting", status: "success", detail: "Tokenized training dataset cleanly" },
      { name: "Validation Split", status: "success", detail: "Split 80% train / 20% validation" },
    ],
  });
});

trainingRouter.post("/api/training/curate", (req, res) => {
  res.json({ curated_count: 12, status: "success" });
});

trainingRouter.post("/api/training/export", (req, res) => {
  res.json({ output_path: "/exports/training_dataset.json", status: "success" });
});
