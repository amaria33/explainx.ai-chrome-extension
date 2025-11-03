import OpenAI from 'openai';

console.log('Explainx.ai Background Service Worker');

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'generateSummary') {
    handleSummaryGeneration(request.text, sendResponse);
    return true; // Keep the message channel open for async response
  }
});

async function handleSummaryGeneration(text, sendResponse) {
  try {
    // Get API key from storage
    const result = await chrome.storage.local.get(['openai_api_key']);
    const apiKey = result.openai_api_key;

    if (!apiKey) {
      sendResponse({ 
        success: false, 
        error: 'No API key configured. Please add your OpenAI API key in the extension popup.' 
      });
      return;
    }

    // Initialize OpenAI client
    const client = new OpenAI({
      apiKey: apiKey,
      dangerouslyAllowBrowser: true // Required for Chrome extension
    });

    // Generate summary using GPT-4o-mini
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are a helpful assistant that creates concise, informative summaries of web page content. Provide a clear summary in 3-5 sentences that captures the main points."
        },
        {
          role: "user",
          content: `Please summarize the following webpage content:\n\n${text.substring(0, 8000)}`
        }
      ],
      temperature: 0.7,
      max_tokens: 300
    });

    const summary = response.choices[0].message.content;

    sendResponse({ 
      success: true, 
      summary: summary 
    });

  } catch (error) {
    console.error('Error generating summary:', error);
    
    let errorMessage = 'Failed to generate summary. ';
    
    if (error.status === 401) {
      errorMessage += 'Invalid API key. Please check your OpenAI API key.';
    } else if (error.status === 429) {
      errorMessage += 'Rate limit exceeded. Please try again later.';
    } else if (error.message) {
      errorMessage += error.message;
    } else {
      errorMessage += 'Please try again.';
    }

    sendResponse({ 
      success: false, 
      error: errorMessage 
    });
  }
}
