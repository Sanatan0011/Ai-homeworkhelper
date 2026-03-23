document.addEventListener('DOMContentLoaded', function () {
    // DOM Elements
    const questionInput = document.getElementById('question-input');
    const submitBtn = document.getElementById('submit-btn');
    const voiceBtn = document.getElementById('voice-btn');
    const imageBtn = document.getElementById('image-btn');
    const clearBtn = document.getElementById('clear-btn');
    const copyBtn = document.getElementById('copy-btn');
    const saveBtn = document.getElementById('save-btn');
    const feedbackBtn = document.getElementById('feedback-btn');
    const responseContent = document.getElementById('response-content');
    const loader = document.getElementById('loader');
    const subjectSelect = document.getElementById('subject');
    const responseTime = document.getElementById('response-time');
    const fileInput = document.getElementById('file-input');

    // Speech Recognition Setup
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition;
    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';
    }

    // Event Listeners
    submitBtn.addEventListener('click', handleQuestionSubmit);
    voiceBtn.addEventListener('click', handleVoiceInput);
    imageBtn.addEventListener('click', () => fileInput.click());
    clearBtn.addEventListener('click', clearAll);
    copyBtn.addEventListener('click', copyResponse);
    saveBtn.addEventListener('click', saveResponse);
    feedbackBtn.addEventListener('click', provideFeedback);
    fileInput.addEventListener('change', handleImageUpload);
    questionInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleQuestionSubmit();
        }
    });

    // Initialize example questions
    initExampleQuestions();

    // Main Functions
    async function handleQuestionSubmit() {
        const question = questionInput.value.trim();
        const subject = subjectSelect.value;

        if (!question) {
            showAlert('Please enter a question');
            return;
        }

        try {
            showLoader();
            clearResponse();
            const startTime = performance.now();

            const answer = await fetchAIResponse(question, subject);

            const endTime = performance.now();
            displayResponse(answer);
            updateResponseTime(endTime - startTime);
        } catch (error) {
            console.error('Error:', error);
            displayError('Failed to get response. Please try again.');
        } finally {
            hideLoader();
        }
    }

    async function fetchAIResponse(question, subject) {
        try {
            const response = await fetch('http://localhost:5000/api/ask', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    question,
                    subject,
                    context: 'Provide detailed, step-by-step explanation suitable for a student.'
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'API request failed');
            }

            const data = await response.json();
            return data.response; // ✅ fixed from data.answer
        } catch (error) {
            console.error('Fetch error:', error);
            throw error;
        }
    }

    function handleVoiceInput() {
        if (!recognition) {
            showAlert('Speech recognition not supported in your browser');
            return;
        }

        recognition.onstart = () => {
            voiceBtn.innerHTML = '<i class="fas fa-microphone-slash"></i>';
            voiceBtn.classList.add('active');
            questionInput.placeholder = 'Listening...';
        };

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            questionInput.value = transcript;
            resetVoiceButton();
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error', event.error);
            resetVoiceButton();
            showAlert('Voice input failed: ' + event.error);
        };

        recognition.onend = resetVoiceButton;

        recognition.start();
    }

    function handleImageUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        showAlert('Image upload would be processed with Gemini Vision in a full implementation');
        console.log('Selected file:', file.name);

        fileInput.value = '';
    }

    function displayResponse(response) {
        if (!response) {
            displayError('No response received from the AI');
            return;
        }

        const formattedResponse = formatResponseText(response);
        responseContent.innerHTML = formattedResponse;

        document.querySelectorAll('pre code').forEach((block) => {
            hljs.highlightElement(block);
        });
    }

    function formatResponseText(text) {
        return text
            .replace(/^# (.*$)/gm, '<h3>$1</h3>')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/`(.*?)`/g, '<code>$1</code>')
            .replace(/```(\w+)?\n([\s\S]*?)\n```/g, '<pre><code class="$1">$2</code></pre>')
            .replace(/\n/g, '<br>')
            .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank">$1</a>');
    }

    function displayError(message) {
        responseContent.innerHTML = `
            <div class="error-message">
                <i class="fas fa-exclamation-circle"></i>
                <p>${message}</p>
            </div>
        `;
    }

    function clearResponse() {
        responseContent.innerHTML = `
            <div class="placeholder">
                <i class="fas fa-comment-dots"></i>
                <p>Your answer will appear here...</p>
            </div>
        `;
        responseTime.textContent = '';
    }

    function clearAll() {
        questionInput.value = '';
        clearResponse();
    }

    function showLoader() {
        loader.classList.remove('hidden');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing';
    }

    function hideLoader() {
        loader.classList.add('hidden');
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Get Answer';
    }

    function resetVoiceButton() {
        voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
        voiceBtn.classList.remove('active');
        questionInput.placeholder = 'Type your homework question here...';
    }

    function updateResponseTime(timeMs) {
        const seconds = (timeMs / 1000).toFixed(2);
        responseTime.textContent = `Generated in ${seconds}s`;
    }

    async function copyResponse() {
        try {
            await navigator.clipboard.writeText(responseContent.innerText);
            showButtonFeedback(copyBtn, '<i class="fas fa-check"></i> Copied!');
        } catch (err) {
            console.error('Failed to copy:', err);
            showAlert('Failed to copy text');
        }
    }

    function saveResponse() {
        if (!responseContent.innerText ||
            responseContent.innerText.includes('Your answer will appear here')) {
            showAlert('No answer to save');
            return;
        }

        showButtonFeedback(saveBtn, '<i class="fas fa-check"></i> Saved!');
        console.log('Saved response:', responseContent.innerText);
    }

    function provideFeedback() {
        showButtonFeedback(feedbackBtn, '<i class="fas fa-check"></i> Thanks!');
        console.log('Feedback provided');
    }

    function showButtonFeedback(button, message) {
        const originalHTML = button.innerHTML;
        button.innerHTML = message;
        setTimeout(() => {
            button.innerHTML = originalHTML;
        }, 2000);
    }

    function showAlert(message) {
        alert(message);
    }

    function initExampleQuestions() {
        const examples = {
            math: "Solve for x: 2x + 5 = 15",
            science: "Explain photosynthesis in simple terms",
            history: "What were the main causes of World War II?",
            english: "Analyze the theme of Macbeth",
            coding: "Write a Python function to reverse a string"
        };

        subjectSelect.addEventListener('change', () => {
            questionInput.placeholder = `E.g.: "${examples[subjectSelect.value]}"`;
        });
    }
});
