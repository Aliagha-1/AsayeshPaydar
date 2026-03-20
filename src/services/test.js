import { chatWithGemini } from './gemini.js';

const test = async () => {
  console.log('Sending request to Gemini...');
  
  try {
    const response = await chatWithGemini('Tell me about solar panels 550 watt price in Afghanistan');
    console.log('Response:');
    console.log('------------------------');
    console.log(response);
    console.log('------------------------');
  } catch (error) {
    console.log('Error:', error.message);
  }
};

test();