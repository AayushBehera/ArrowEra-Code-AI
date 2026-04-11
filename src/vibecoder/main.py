"""The main entry point for the VibeCoder Autonomous Agent.

Orchestrates the Plan -> Act -> Observe loop.
"""

import sys
import os
from pathlib import Path

# Add project root to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))

from llm_ai_coder.cli.models import get_model_manager
from vibecoder.memory.memory_manager import MemoryManager
from vibecoder.agent_core.task_manager import TaskManager


def main():
    print("===================================================")
    print("      VibeCoder Final Form - Autonomous Mode      ")
    print("===================================================\n")
    
    # 1. Initialize System Services
    manager = get_model_manager()
    print("Initializing LLM...")
    if not manager.is_loaded():
        manager.load_model(verbose=False)
        
    if not manager.is_loaded():
        print("❌ Critical Error: Unable to instantiate local AI model.")
        return
        
    print("✅ System Ready. Workspace mapped to D:\\LOCAL")
    
    memory = MemoryManager()
    
    # Use robust TaskManager instead of simple executor
    task_manager = TaskManager(memory)
    
    # 2. Get User Input
    objective = input("\n👑 What do you want to build? \n> ")
    if not objective:
        return
        
    # Start fresh session
    memory.clear_short_term()
    memory.append_short_term("user", f"New Objective: {objective}")
    
    # 3. Queue Objectives
    print("\n📝 Planning execution phases...")
    task_manager.add_objective(objective)
    
    confirm = input("\nProceed with execution? (Y/n): ")
    if confirm.lower() == 'n':
        print("Aborted.")
        return
        
    # 4. Process Queue Loop
    result = task_manager.process_queue()
    print(f"\n✅ Process Result: {result}")
        
    # 5. Long Term Storage
    memory.log_completed_task(objective, "Completed via TaskManager.")
    print("\n🎉 MISSION ACCOMPLISHED.")


if __name__ == "__main__":
    main()
