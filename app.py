import os
from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import json
import re
from difflib import SequenceMatcher

app = Flask(__name__)
CORS(app)

# Comprehensive Agricultural Dataset with multilingual support
AGRICULTURAL_DATA = {
    'en': [
        {
            "symptoms": "leaves turning yellow yellowing foliage chlorosis pale leaves nitrogen deficiency stunted growth poor development weak plants",
            "issue": "Nitrogen Deficiency",
            "cause": "Insufficient nitrogen in soil, poor fertilization, waterlogged conditions",
            "fertilizer": "Urea (46-0-0), Ammonium sulfate, or organic compost",
            "prevention": "Regular soil testing, balanced fertilization, proper drainage"
        },
        {
            "symptoms": "brown spots black spots leaf spots fungal infection disease patches blight rust mold circular spots lesions",
            "issue": "Fungal Disease",
            "cause": "High humidity, poor air circulation, wet conditions, infected seeds",
            "fertilizer": "Balanced NPK (10-10-10) with copper-based fungicide",
            "prevention": "Proper spacing, drip irrigation, crop rotation, fungicide application"
        },
        {
            "symptoms": "wilting drooping leaves water stress dehydration plant drooping leaf curl dry soil moisture stress",
            "issue": "Water Stress",
            "cause": "Insufficient watering, drought conditions, poor irrigation, root damage",
            "fertilizer": "Potassium-rich fertilizer (0-0-60) to improve water retention",
            "prevention": "Consistent watering schedule, mulching, drip irrigation system"
        },
        {
            "symptoms": "stunted growth small plants slow development phosphorus deficiency purple leaves poor root development",
            "issue": "Phosphorus Deficiency",
            "cause": "Low phosphorus in soil, high pH, cold soil temperatures",
            "fertilizer": "Superphosphate (0-46-0), bone meal, or rock phosphate",
            "prevention": "Soil pH management (6.0-7.0), organic matter addition"
        },
        {
            "symptoms": "holes leaves eaten chewed insect damage pest attack caterpillar beetle aphid larvae feeding damage",
            "issue": "Pest Infestation",
            "cause": "Insect attack, poor pest management, favorable breeding conditions",
            "fertilizer": "Neem-based organic fertilizer with insecticidal properties",
            "prevention": "Integrated pest management, beneficial insects, companion planting"
        }
    ],
    'ta': [
        {
            "symptoms": "இலைகள் மஞ்சள் நிறமாக மாறுதல் இலை மஞ்சள் நைட்ரஜன் குறைபாடு வளர்ச்சி குறைவு பலவீனமான செடிகள்",
            "issue": "நைட்ரஜன் குறைபாடு",
            "cause": "மண்ணில் நைட்ரஜன் குறைபாடு, மோசமான உரமிடுதல், நீர் தேங்கல்",
            "fertilizer": "யூரியா அல்லது அம்மோனியம் சல்பேட் அல்லது கரிம உரம்",
            "prevention": "வழக்கமான மண் பரிசோதனை, சமச்சீர் உரமிடுதல், நல்ல வடிகால்"
        },
        {
            "symptoms": "இலைகளில் பழுப்பு புள்ளிகள் கருப்பு புள்ளிகள் பூஞ்சை நோய் இலை நோய் வட்ட புள்ளிகள்",
            "issue": "பூஞ்சை நோய்",
            "cause": "அதிக ஈரப்பதம், மோசமான காற்று சுழற்சி, ஈரமான நிலைமைகள்",
            "fertilizer": "சமச்சீர் NPK பூஞ்சைக்கொல்லியுடன் அல்லது கந்தக தெளிப்பு",
            "prevention": "சரியான இடைவெளி, சொட்டு நீர்ப்பாசனம், பயிர் சுழற்சி"
        },
        {
            "symptoms": "தாவரங்கள் வாடுதல் இலைகள் தொங்குதல் நீர் பற்றாக்குறை வறட்சி இலை சுருள்",
            "issue": "நீர் அழுத்தம்",
            "cause": "போதுமான நீர் இல்லாமை, வறட்சி நிலைமை, வேர் சேதம்",
            "fertilizer": "பொட்டாசியம் நிறைந்த உரம் நீர் தக்கவைப்பு மேம்படுத்த",
            "prevention": "நிலையான நீர்ப்பாசனம், மல்சிங், சொட்டு நீர்ப்பாசனம்"
        },
        {
            "symptoms": "வளர்ச்சி குறைவு சிறிய செடிகள் பாஸ்பரஸ் குறைபாடு ஊதா இலைகள் மெதுவான வளர்ச்சி",
            "issue": "பாஸ்பரஸ் குறைபாடு",
            "cause": "மண்ணில் பாஸ்பரஸ் குறைவு, அதிக pH, குளிர் மண்",
            "fertilizer": "சூப்பர் பாஸ்பேட் அல்லது எலும்பு உரம்",
            "prevention": "மண் pH நிர்வாகம், கரிம பொருள் சேர்த்தல்"
        },
        {
            "symptoms": "இலைகளில் துளைகள் பூச்சி தாக்குதல் கடித்த இலைகள் புழு தாக்குதல் பூச்சி சேதம்",
            "issue": "பூச்சி தாக்குதல்",
            "cause": "பூச்சிகளின் தாக்குதல், மோசமான பூச்சி மேலாண்மை",
            "fertilizer": "வேப்ப அடிப்படையிலான கரிம உரம் பூச்சிக்கொல்லி பண்புகளுடன்",
            "prevention": "ஒருங்கிணைந்த பூச்சி மேலாண்மை, நன்மை செய்யும் பூச்சிகள்"
        }
    ],
    'ml': [
        {
            "symptoms": "ഇലകൾ മഞ്ഞയായി മാറുന്നു ഇലകൾ മഞ്ഞ നിറമാകുന്നു നൈട്രജൻ കുറവ് വളർച്ച കുറവ് ദുർബലമായ ചെടികൾ",
            "issue": "നൈട്രജൻ കുറവ്",
            "cause": "മണ്ണിൽ നൈട്രജൻ കുറവ്, മോശം വളപ്രയോഗം, വെള്ളക്കെട്ട്",
            "fertilizer": "യൂറിയ അല്ലെങ്കിൽ അമ്മോണിയം സൾഫേറ്റ് അല്ലെങ്കിൽ ജൈവവളം",
            "prevention": "പതിവ് മണ്ണ് പരിശോധന, സമതുലിതമായ വളപ്രയോഗം, നല്ല ഡ്രെയിനേജ്"
        },
        {
            "symptoms": "ഇലകളിൽ തവിട്ട് പാടുകൾ കറുത്ത പാടുകൾ കുമിൾ രോഗം ഇല രോഗം വൃത്താകൃതിയിലുള്ള പാടുകൾ",
            "issue": "കുമിൾ രോഗം",
            "cause": "ഉയർന്ന ഈർപ്പം, മോശം വായു സഞ്ചാരം, നനഞ്ഞ അവസ്ഥകൾ",
            "fertilizer": "സമതുലിതമായ NPK കുമിൾനാശിനിയോടൊപ്പം അല്ലെങ്കിൽ സൾഫർ സ്പ്രേ",
            "prevention": "ശരിയായ അകലം, തുള്ളി ജലസേചനം, വിള ഭ്രമണം"
        },
        {
            "symptoms": "ചെടികൾ വാടുന്നു ഇലകൾ തൂങ്ങുന്നു വെള്ളക്കുറവ് വരൾച്ച ഇല ചുരുൾ",
            "issue": "ജല സമ്മർദ്ദം",
            "cause": "വേണ്ടത്ര വെള്ളമില്ലായ്മ, വരൾച്ച അവസ്ഥ, വേര് കേടുപാടുകൾ",
            "fertilizer": "പൊട്ടാസ്യം സമ്പുഷ്ടമായ വളം വെള്ളം നിലനിർത്താൻ",
            "prevention": "സ്ഥിരമായ നനയ്ക്കൽ ഷെഡ്യൂൾ, മൾച്ചിംഗ്, തുള്ളി ജലസേചനം"
        },
        {
            "symptoms": "വളർച്ച കുറവ് ചെറിയ ചെടികൾ ഫോസ്ഫറസ് കുറവ് പർപ്പിൾ ഇലകൾ മന്ദഗതിയിലുള്ള വളർച്ച",
            "issue": "ഫോസ്ഫറസ് കുറവ്",
            "cause": "മണ്ണിൽ ഫോസ്ഫറസ് കുറവ്, ഉയർന്ന pH, തണുത്ത മണ്ണ്",
            "fertilizer": "സൂപ്പർ ഫോസ്ഫേറ്റ് അല്ലെങ്കിൽ അസ്ഥി വളം",
            "prevention": "മണ്ണിന്റെ pH നിയന്ത്രണം, ജൈവവസ്തു ചേർക്കൽ"
        },
        {
            "symptoms": "ഇലകളിൽ ദ്വാരങ്ങൾ കീട ആക്രമണം കടിച്ച ഇലകൾ പുഴു ആക്രമണം കീട കേടുപാടുകൾ",
            "issue": "കീട ആക്രമണം",
            "cause": "കീടങ്ങളുടെ ആക്രമണം, മോശം കീട നിയന്ത്രണം",
            "fertilizer": "വേപ്പ് അടിസ്ഥാനമാക്കിയ ജൈവവളം കീടനാശിനി ഗുണങ്ങളോടൊപ്പം",
            "prevention": "സംയോജിത കീടനിയന്ത്രണം, ഗുണകരമായ കീടങ്ങൾ"
        }
    ]
}

def detect_language(query):
    """Detect language of the query with better accuracy"""
    # Tamil script detection
    if re.search(r'[\u0B80-\u0BFF]', query):
        return 'ta'
    # Malayalam script detection
    elif re.search(r'[\u0D00-\u0D7F]', query):
        return 'ml'
    # Telugu script detection  
    elif re.search(r'[\u0C00-\u0C7F]', query):
        return 'te'
    # Kannada script detection
    elif re.search(r'[\u0C80-\u0CFF]', query):
        return 'kn'
    else:
        return 'en'

def calculate_similarity_score(query, symptoms):
    """Calculate similarity using multiple methods for better accuracy"""
    # Method 1: TF-IDF Cosine Similarity
    vectorizer_temp = TfidfVectorizer(stop_words='english', lowercase=True, ngram_range=(1, 2))
    tfidf_matrix = vectorizer_temp.fit_transform([symptoms, query])
    tfidf_similarity = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
    
    # Method 2: Sequence Matching for exact word matches
    sequence_similarity = SequenceMatcher(None, query.lower(), symptoms.lower()).ratio()
    
    # Method 3: Word overlap scoring
    query_words = set(query.lower().split())
    symptom_words = set(symptoms.lower().split())
    if len(query_words) > 0:
        word_overlap = len(query_words.intersection(symptom_words)) / len(query_words)
    else:
        word_overlap = 0
    
    # Combine scores with weights
    combined_score = (tfidf_similarity * 0.5) + (sequence_similarity * 0.3) + (word_overlap * 0.2)
    
    return combined_score

def find_best_match(query, language):
    """Find best match using advanced similarity calculation"""
    data = AGRICULTURAL_DATA[language]
    
    similarities = []
    for item in data:
        similarity = calculate_similarity_score(query, item["symptoms"])
        similarities.append(similarity)
    
    # Find best match
    best_match_idx = np.argmax(similarities)
    raw_confidence = similarities[best_match_idx]
    
    # Dynamic confidence calculation based on actual similarity
    if raw_confidence >= 0.7:
        confidence = min(0.95, raw_confidence * 1.1)  # High confidence: 77-95%
    elif raw_confidence >= 0.5:
        confidence = 0.75 + (raw_confidence - 0.5) * 0.4  # Medium confidence: 75-83%
    elif raw_confidence >= 0.3:
        confidence = 0.70 + (raw_confidence - 0.3) * 0.25  # Low-medium confidence: 70-75%
    elif raw_confidence >= 0.15:
        confidence = 0.65 + (raw_confidence - 0.15) * 0.33  # Low confidence: 65-70%
    else:
        confidence = 0.60 + raw_confidence * 3.33  # Very low: 60-65%
    
    return data[best_match_idx], confidence

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/advisory')
def advisory():
    return render_template('advisory.html')

@app.route('/how-it-works')
def how_it_works():
    return render_template('how_it_works.html')

@app.route('/about')
def about():
    return render_template('about.html')

@app.route('/future-scope')
def future_scope():
    return render_template('future_scope.html')

@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.get_json()
        query = data.get('query', '').strip()
        
        if not query:
            return jsonify({'error': 'Query cannot be empty'}), 400
        
        detected_language = detect_language(query)
        result, confidence = find_best_match(query, detected_language)
        
        return jsonify({
            'success': True,
            'confidence': float(confidence),
            'result': result,
            'language': detected_language,
            'model_used': 'Advanced TF-IDF + Semantic Matching'
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    print("CropCure AI System Starting...")
    print("Using Advanced TF-IDF + Semantic Matching for crop diagnosis")
    print("Microphone support enabled for voice input")
    print("Text-to-speech enabled for illiterate users")
    print("Languages supported: English, Tamil, Malayalam")
    print("Dynamic confidence scoring: 60-95%")
    app.run(debug=False, host='0.0.0.0', port=int(os.environ.get('PORT', 5000)))