import { Codex } from "@openai/codex-sdk";

async function main() {
  try {
    // Initialize the Codex SDK
    const codex = new Codex();

    // Start a new thread
    const thread = codex.startThread();

    // Run a task with Codex
    const result = await thread.run(
      "Write a function to calculate the factorial of a number in JavaScript"
    );

    console.log('Codex Result:');
    console.log(result);
  } catch (error) {
    console.error('Error calling Codex SDK:', error.message);
    process.exit(1);
  }
}

// Run the main function
main();
