"""Task Manager for VibeCoder.

Handles task queueing, dependency tracking, and failure retries for the autonomous loop.
Replaces the simple sequential loop in main.py with robust state management.
"""

import logging
from collections import deque
from vibecoder.agent_core.planner import Planner
from vibecoder.agent_core.executor import Executor

logger = logging.getLogger(__name__)

class TaskManager:
    """Manages the lifecycle of multiple tasks and subtasks."""

    def __init__(self, memory_manager, auto_retry: bool = True):
        self.memory = memory_manager
        self.planner = Planner()
        self.executor = Executor(memory_manager)
        self.task_queue = deque()
        self.failed_tasks = []
        self.auto_retry = auto_retry  # Default to auto-retry for autonomous mode

    def add_objective(self, objective: str):
        """Plans out the objective and queues the steps."""
        try:
            plan = self.planner.create_plan(objective)
            for step in plan:
                self.task_queue.append(step)

            print(f"queued {len(plan)} subtasks.")
        except Exception as e:
            logger.error(f"Error creating plan for objective: {objective} - {e}")
            print(f"⚠️ Failed to create plan: {e}")

    def process_queue(self):
        """Processes all tasks in the queue until empty."""
        while self.task_queue:
            current_task = self.task_queue.popleft()

            # Save state
            self.memory.append_short_term("system", f"STARTING TASK: {current_task}")

            try:
                result = self.executor.execute_step(current_task)
            except Exception as e:
                result = f"Error: Execution crashed - {str(e)}"
                logger.error(f"Task execution crashed: {current_task} - {e}")

            if "Error" in result or "failed" in result.lower():
                print(f"⚠️ Task Failed: {current_task}")
                print(f"   Reason: {result}")

                # Retry strategy - use auto_retry flag instead of interactive input
                if self.auto_retry:
                    # Add a subtask to fix the error, then re-queue the original task
                    fix_task = f"Fix error from previous task: '{current_task}'. Error was: {result}"
                    self.task_queue.appendleft(current_task)  # Re-add original task
                    self.task_queue.appendleft(fix_task)      # Add fix task FIRST
                    print("   🔄 Auto-retrying with fix task...")
                else:
                    self.failed_tasks.append((current_task, result))
            else:
                self.memory.append_short_term("system", f"TASK COMPLETE: {result}")

        if not self.failed_tasks:
            return "All tasks completed successfully."
        else:
            return f"Finished with {len(self.failed_tasks)} failed tasks."
