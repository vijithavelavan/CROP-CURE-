document.addEventListener('DOMContentLoaded', function() {
    const queryInput = document.getElementById('queryInput');
    const submitBtn = document.getElementById('submitQuery');
    const micButton = document.getElementById('micButton');
    const loading = document.getElementById('loading');
    const results = document.getElementById('results');
    const charCount = document.querySelector('.char-count');

    // Speech Recognition Setup
    let recognition = null;
    let isListening = false;

    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onstart = function() {
            isListening = true;
            if (micButton) {
                micButton.classList.add('listening');
                micButton.innerHTML = '<span class="mic-icon">🔴</span><span class="mic-text">Listening...</span>';
            }
        };

        recognition.onresult = function(event) {
            const transcript = event.results[0][0].transcript;
            if (queryInput) {
                queryInput.value = transcript;
                updateCharCount();
            }
        };

        recognition.onerror = function(event) {
            showNotification('Voice recognition error: ' + event.error, 'error');
        };

        recognition.onend = function() {
            isListening = false;
            if (micButton) {
                micButton.classList.remove('listening');
                micButton.innerHTML = '<span class="mic-icon">🎤</span><span class="mic-text">Voice</span>';
            }
        };
    }

    // Microphone button handler
    if (micButton) {
        if (recognition) {
            micButton.addEventListener('click', function() {
                if (isListening) {
                    recognition.stop();
                } else {
                    // Set language based on selection
                    const languageSelect = document.getElementById('language');
                    if (languageSelect) {
                        const langMap = {
                            'en': 'en-US',
                            'ta': 'ta-IN',
                            'te': 'te-IN',
                            'ml': 'ml-IN',
                            'kn': 'kn-IN'
                        };
                        recognition.lang = langMap[languageSelect.value] || 'en-US';
                    }
                    recognition.start();
                }
            });
        } else {
            micButton.style.display = 'none';
        }
    }

    // Character counter
    function updateCharCount() {
        if (queryInput && charCount) {
            const count = queryInput.value.length;
            charCount.textContent = `${count} characters`;
        }
    }
    
    if (queryInput && charCount) {
        queryInput.addEventListener('input', updateCharCount);
    }

    // Submit button handler
    if (submitBtn) {
        submitBtn.addEventListener('click', handleQuery);
    }

    // Enter key handler - only submit on Enter (not Shift+Enter)
    if (queryInput) {
        queryInput.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault(); // Prevent new line
                handleQuery();
            }
        });
    }

    async function handleQuery() {
        const query = queryInput.value.trim();
        
        if (!query) {
            showNotification('Please describe your crop problem', 'warning');
            return;
        }

        showLoading();
        
        try {
            const response = await fetch('/predict', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ query: query })
            });

            const data = await response.json();

            if (data.success) {
                setTimeout(() => {
                    displayResults(data.result, data.confidence, data.language);
                }, 2000);
            } else {
                throw new Error(data.error || 'Unknown error occurred');
            }

        } catch (error) {
            hideLoading();
            showNotification('Error: ' + error.message, 'error');
        }
    }

    function showLoading() {
        if (loading && results) {
            loading.classList.remove('hidden');
            results.classList.add('hidden');
            
            const steps = loading.querySelectorAll('.step');
            steps.forEach((step, index) => {
                setTimeout(() => {
                    step.classList.add('active');
                }, (index + 1) * 600);
            });
        }
        
        if (submitBtn) {
            submitBtn.disabled = true;
            const buttonText = submitBtn.querySelector('.button-text');
            const buttonLoader = submitBtn.querySelector('.button-loader');
            if (buttonText && buttonLoader) {
                buttonText.classList.add('hidden');
                buttonLoader.classList.remove('hidden');
            }
        }
    }

    function hideLoading() {
        if (loading) {
            loading.classList.add('hidden');
        }
        
        if (submitBtn) {
            submitBtn.disabled = false;
            const buttonText = submitBtn.querySelector('.button-text');
            const buttonLoader = submitBtn.querySelector('.button-loader');
            if (buttonText && buttonLoader) {
                buttonText.classList.remove('hidden');
                buttonLoader.classList.add('hidden');
            }
        }
    }

    function displayResults(result, confidence, language) {
        hideLoading();
        
        const fields = {
            'issue': result.issue,
            'cause': result.cause,
            'fertilizer': result.fertilizer,
            'prevention': result.prevention,
            'confidence': Math.round(confidence * 100)
        };
        
        Object.keys(fields).forEach(key => {
            const element = document.getElementById(key);
            if (element) {
                element.textContent = fields[key];
            }
        });

        // Show detected language
        const langNames = {
            'en': 'English',
            'ta': 'Tamil',
            'te': 'Telugu',
            'ml': 'Malayalam',
            'kn': 'Kannada'
        };
        
        if (language && language !== 'en') {
            showNotification(`Response provided in ${langNames[language]}`, 'info');
        }

        if (results) {
            results.classList.remove('hidden');
            results.scrollIntoView({ behavior: 'smooth', block: 'start' });
            
            const cards = results.querySelectorAll('.result-card');
            cards.forEach((card, index) => {
                card.style.opacity = '0';
                card.style.transform = 'translateY(20px)';
                setTimeout(() => {
                    card.style.transition = 'all 0.5s ease';
                    card.style.opacity = '1';
                    card.style.transform = 'translateY(0)';
                }, index * 150);
            });
            
            // Add text-to-speech functionality
            addTextToSpeechControls(result, language);
        }
    }

    function showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <span>${message}</span>
            <button class="notification-close">&times;</button>
        `;
        
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'error' ? '#ff4444' : type === 'warning' ? '#ffaa00' : '#4CAF50'};
            color: white;
            padding: 16px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10000;
            display: flex;
            align-items: center;
            gap: 12px;
            font-weight: 500;
            transform: translateX(100%);
            transition: transform 0.3s ease;
            max-width: 350px;
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);
        
        const closeBtn = notification.querySelector('.notification-close');
        closeBtn.style.cssText = `
            background: none;
            border: none;
            color: white;
            font-size: 20px;
            cursor: pointer;
            padding: 0;
            margin-left: 8px;
        `;
        
        closeBtn.addEventListener('click', () => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (document.body.contains(notification)) {
                    document.body.removeChild(notification);
                }
            }, 300);
        });
        
        setTimeout(() => {
            if (document.body.contains(notification)) {
                notification.style.transform = 'translateX(100%)';
                setTimeout(() => {
                    if (document.body.contains(notification)) {
                        document.body.removeChild(notification);
                    }
                }, 300);
            }
        }, 5000);
    }

    // Text-to-Speech functionality
    let currentSpeech = null;
    let isPlaying = false;

    function addTextToSpeechControls(result, language) {
        // Remove existing TTS controls if any
        const existingTTS = document.querySelector('.tts-controls');
        if (existingTTS) {
            existingTTS.remove();
        }

        // Create TTS controls
        const ttsControls = document.createElement('div');
        ttsControls.className = 'tts-controls';
        ttsControls.innerHTML = `
            <div class="tts-header">
                <span class="tts-icon">🔊</span>
                <h3>Listen to Recommendations</h3>
            </div>
            <div class="tts-buttons">
                <button id="playFullReport" class="tts-btn primary">
                    <span class="btn-icon">▶️</span>
                    <span class="btn-text">Play Full Report</span>
                </button>
                <button id="testVoice" class="tts-btn test">
                    <span class="btn-icon">🎤</span>
                    <span class="btn-text">Test Voice</span>
                </button>
                <button id="playIssue" class="tts-btn">
                    <span class="btn-icon">🔍</span>
                    <span class="btn-text">Issue</span>
                </button>
                <button id="playCause" class="tts-btn">
                    <span class="btn-icon">🧬</span>
                    <span class="btn-text">Cause</span>
                </button>
                <button id="playFertilizer" class="tts-btn">
                    <span class="btn-icon">🌿</span>
                    <span class="btn-text">Treatment</span>
                </button>
                <button id="playPrevention" class="tts-btn">
                    <span class="btn-icon">🛡️</span>
                    <span class="btn-text">Prevention</span>
                </button>
                <button id="stopSpeech" class="tts-btn stop hidden">
                    <span class="btn-icon">⏹️</span>
                    <span class="btn-text">Stop</span>
                </button>
            </div>
            <div class="tts-status">
                <span id="ttsStatus">Ready to speak</span>
            </div>
        `;

        // Insert TTS controls after result header
        const resultHeader = document.querySelector('.result-header');
        if (resultHeader) {
            resultHeader.insertAdjacentElement('afterend', ttsControls);
        }

        // Set up speech synthesis
        if ('speechSynthesis' in window) {
            setupSpeechHandlers(result, language);
        } else {
            ttsControls.innerHTML = '<p style="color: #666; text-align: center; padding: 20px;">🚫 Text-to-speech not supported in this browser</p>';
        }
    }

    function setupSpeechHandlers(result, language) {
        const playFullReport = document.getElementById('playFullReport');
        const testVoice = document.getElementById('testVoice');
        const playIssue = document.getElementById('playIssue');
        const playCause = document.getElementById('playCause');
        const playFertilizer = document.getElementById('playFertilizer');
        const playPrevention = document.getElementById('playPrevention');
        const stopSpeech = document.getElementById('stopSpeech');
        const ttsStatus = document.getElementById('ttsStatus');

        // Full report text based on language
        let fullReport;
        if (language === 'en') {
            fullReport = `Agricultural Diagnosis Report. Issue identified: ${result.issue}. Cause: ${result.cause}. Recommended treatment: ${result.fertilizer}. Prevention measures: ${result.prevention}.`;
        } else {
            // For regional languages, create a natural flow
            fullReport = `${result.issue}. ${result.cause}. ${result.fertilizer}. ${result.prevention}.`;
        }

        // Individual text segments
        const textSegments = {
            issue: language === 'en' ? `Issue: ${result.issue}` : result.issue,
            cause: language === 'en' ? `Cause: ${result.cause}` : result.cause,
            fertilizer: language === 'en' ? `Treatment: ${result.fertilizer}` : result.fertilizer,
            prevention: language === 'en' ? `Prevention: ${result.prevention}` : result.prevention
        };

        // Test voice messages
        const testMessages = {
            'en': 'Hello, this is a voice test for English language.',
            'ta': 'வணக்கம், இது தமிழ் மொழிக்கான குரல் சோதனை.',
            'ml': 'നമസ്കാരം, ഇത് മലയാളം ഭാഷയ്ക്കുള്ള ശബ്ദ പരിശോധനയാണ്.',
            'te': 'నమస్కారం, ఇది తెలుగు భాషకు వాయిస్ టెస్ట్.',
            'kn': 'ನಮಸ್ಕಾರ, ಇದು ಕನ್ನಡ ಭಾಷೆಗೆ ಧ್ವನಿ ಪರೀಕ್ಷೆ.'
        };

        // Event handlers
        playFullReport.addEventListener('click', () => speakText(fullReport, language, ttsStatus));
        testVoice.addEventListener('click', () => speakText(testMessages[language] || testMessages['en'], language, ttsStatus));
        playIssue.addEventListener('click', () => speakText(textSegments.issue, language, ttsStatus));
        playCause.addEventListener('click', () => speakText(textSegments.cause, language, ttsStatus));
        playFertilizer.addEventListener('click', () => speakText(textSegments.fertilizer, language, ttsStatus));
        playPrevention.addEventListener('click', () => speakText(textSegments.prevention, language, ttsStatus));
        stopSpeech.addEventListener('click', () => stopCurrentSpeech(ttsStatus));
    }

    function speakText(text, language, statusElement) {
        // Stop any current speech
        if (currentSpeech) {
            speechSynthesis.cancel();
        }

        // Create new speech synthesis utterance
        currentSpeech = new SpeechSynthesisUtterance(text);
        
        // Wait for voices to load if not already loaded
        if (speechSynthesis.getVoices().length === 0) {
            speechSynthesis.addEventListener('voiceschanged', () => {
                setupVoiceAndSpeak(currentSpeech, text, language, statusElement);
            }, { once: true });
        } else {
            setupVoiceAndSpeak(currentSpeech, text, language, statusElement);
        }
    }

    function setupVoiceAndSpeak(utterance, text, language, statusElement) {
        const voices = speechSynthesis.getVoices();
        let selectedVoice = null;
        
        // Language-specific voice selection with better matching
        const voiceSelectors = {
            'en': (voice) => {
                const name = voice.name.toLowerCase();
                const lang = voice.lang.toLowerCase();
                return (lang.includes('en-') && 
                       (name.includes('female') || name.includes('zira') || 
                        name.includes('samantha') || name.includes('hazel') ||
                        name.includes('karen') || name.includes('moira'))) ||
                       (lang === 'en-us' || lang === 'en-gb');
            },
            'ta': (voice) => {
                const name = voice.name.toLowerCase();
                const lang = voice.lang.toLowerCase();
                return lang.includes('ta') || name.includes('tamil') || 
                       name.includes('தமிழ்') || lang === 'ta-in';
            },
            'ml': (voice) => {
                const name = voice.name.toLowerCase();
                const lang = voice.lang.toLowerCase();
                return lang.includes('ml') || name.includes('malayalam') || 
                       name.includes('മലയാളം') || lang === 'ml-in';
            },
            'te': (voice) => {
                const name = voice.name.toLowerCase();
                const lang = voice.lang.toLowerCase();
                return lang.includes('te') || name.includes('telugu') || 
                       name.includes('తెలుగు') || lang === 'te-in';
            },
            'kn': (voice) => {
                const name = voice.name.toLowerCase();
                const lang = voice.lang.toLowerCase();
                return lang.includes('kn') || name.includes('kannada') || 
                       name.includes('ಕನ್ನಡ') || lang === 'kn-in';
            }
        };
        
        // Find the best voice for the language
        const selector = voiceSelectors[language];
        if (selector) {
            selectedVoice = voices.find(selector);
        }
        
        // Fallback to any voice with matching language code
        if (!selectedVoice) {
            const langCodes = {
                'en': ['en-us', 'en-gb', 'en-au', 'en'],
                'ta': ['ta-in', 'ta'],
                'ml': ['ml-in', 'ml'],
                'te': ['te-in', 'te'],
                'kn': ['kn-in', 'kn']
            };
            
            const codes = langCodes[language] || ['en-us'];
            for (const code of codes) {
                selectedVoice = voices.find(voice => voice.lang.toLowerCase().startsWith(code));
                if (selectedVoice) break;
            }
        }
        
        // Final fallback for English
        if (!selectedVoice && language === 'en') {
            selectedVoice = voices.find(voice => 
                voice.lang.toLowerCase().includes('en') ||
                voice.name.toLowerCase().includes('english')
            );
        }
        
        // Ultimate fallback
        if (!selectedVoice && voices.length > 0) {
            selectedVoice = voices[0];
        }
        
        if (selectedVoice) {
            utterance.voice = selectedVoice;
            console.log(`Selected voice: ${selectedVoice.name} (${selectedVoice.lang}) for language: ${language}`);
        }
        
        // Configure speech parameters for slow, clear pronunciation
        if (language === 'en') {
            utterance.rate = 0.8;   // Normal speed for English
            utterance.pitch = 1.1;  // Slightly higher pitch for female voice
        } else {
            utterance.rate = 0.6;   // Much slower for regional languages
            utterance.pitch = 1.0;  // Normal pitch for clarity
        }
        
        utterance.volume = 1.0; // Full volume
        
        // Set language code
        const langCodes = {
            'en': 'en-US',
            'ta': 'ta-IN',
            'ml': 'ml-IN',
            'te': 'te-IN',
            'kn': 'kn-IN'
        };
        utterance.lang = langCodes[language] || 'en-US';
        
        // Event handlers
        utterance.onstart = () => {
            isPlaying = true;
            statusElement.textContent = '🔊 Speaking...';
            document.getElementById('stopSpeech').classList.remove('hidden');
            document.querySelectorAll('.tts-btn:not(.stop)').forEach(btn => btn.disabled = true);
        };
        
        utterance.onend = () => {
            isPlaying = false;
            statusElement.textContent = '✅ Finished speaking';
            document.getElementById('stopSpeech').classList.add('hidden');
            document.querySelectorAll('.tts-btn:not(.stop)').forEach(btn => btn.disabled = false);
            setTimeout(() => {
                statusElement.textContent = 'Ready to speak';
            }, 2000);
        };
        
        utterance.onerror = (event) => {
            isPlaying = false;
            statusElement.textContent = '❌ Speech error occurred';
            document.getElementById('stopSpeech').classList.add('hidden');
            document.querySelectorAll('.tts-btn:not(.stop)').forEach(btn => btn.disabled = false);
            console.error('Speech synthesis error:', event.error);
            
            // Try fallback with default voice
            if (event.error === 'language-not-supported' && language !== 'en') {
                setTimeout(() => {
                    statusElement.textContent = 'Trying English fallback...';
                    speakText(text, 'en', statusElement);
                }, 1000);
            }
        };
        
        // Start speaking
        try {
            speechSynthesis.speak(utterance);
        } catch (error) {
            console.error('Speech synthesis failed:', error);
            statusElement.textContent = '❌ Speech not available';
        }
    }

    function stopCurrentSpeech(statusElement) {
        if (currentSpeech && isPlaying) {
            speechSynthesis.cancel();
            isPlaying = false;
            statusElement.textContent = '⏹️ Stopped';
            document.getElementById('stopSpeech').classList.add('hidden');
            document.querySelectorAll('.tts-btn:not(.stop)').forEach(btn => btn.disabled = false);
            setTimeout(() => {
                statusElement.textContent = 'Ready to speak';
            }, 1500);
        }
    }
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });

    let lastScrollTop = 0;
    const navbar = document.querySelector('.navbar');
    
    window.addEventListener('scroll', function() {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        
        if (navbar) {
            if (scrollTop > lastScrollTop && scrollTop > 100) {
                navbar.style.transform = 'translateY(-100%)';
            } else {
                navbar.style.transform = 'translateY(0)';
            }
            
            if (scrollTop > 50) {
                navbar.style.background = 'rgba(255, 255, 255, 0.98)';
                navbar.style.backdropFilter = 'blur(20px)';
            } else {
                navbar.style.background = 'rgba(255, 255, 255, 0.95)';
            }
        }
        
        lastScrollTop = scrollTop;
    });
});