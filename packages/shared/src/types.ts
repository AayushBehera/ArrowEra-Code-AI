export interface ChatMessageItem {
  id: string;
  session_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
}

export interface ChatSessionItem {
  session_id: string;
  title: string;
  preview: string;
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface BatchAnalysisResult {
  original_input: string;
  detected_distortion: string;
  clarity_score: number;
  emotion_analysis: string;
}

export interface BatchAnalysisResponse {
  total_analyzed: number;
  average_clarity_score: number;
  distortion_distribution: Record<string, number>;
  results: BatchAnalysisResult[];
}

export interface DriftAnalysisResponse {
  drift_detected: boolean;
  drift_score: number;
  drift_direction: "increasing" | "decreasing" | "stable";
  summary: string;
  changes: Record<string, string>;
  recommendations: string[];
}

export interface CognitiveFingerprintResponse {
  thinking_style: string;
  complexity: number;
  reasoning_depth: number;
  emotional_tone: string;
  communication_style: string;
  summary: string;
  cognitive_strengths: string[];
  cognitive_biases: string[];
}

export interface WorkflowStep {
  id: string;
  title: string;
  purpose: string;
  status: "completed" | "in_progress" | "planned";
  inputs: string[];
  outputs: string[];
  tooling: string[];
}

export interface AutomationPlanResponse {
  goal: string;
  summary: string;
  workflow_type: string;
  estimated_complexity: "low" | "medium" | "high";
  steps: WorkflowStep[];
  risks: string[];
  success_metrics: string[];
}
