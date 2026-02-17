import requests
import json

# Test different queries to ensure AI is working properly
test_queries = [
    "My tomato leaves are turning yellow",
    "There are brown spots on my plant leaves", 
    "My plants are wilting and drooping",
    "The plants are growing very slowly and are small",
    "There are holes in my crop leaves",
    "Leaf edges are turning brown and burnt",
    "Yellow between leaf veins but veins stay green",
    "White powdery coating on leaves"
]

def test_ai_system():
    url = "http://localhost:5000/predict"
    
    print("🧪 Testing AgroBERT AI System")
    print("=" * 50)
    
    for i, query in enumerate(test_queries, 1):
        try:
            response = requests.post(url, json={"query": query})
            data = response.json()
            
            if data.get('success'):
                result = data['result']
                confidence = data['confidence']
                print(f"\n{i}. Query: {query}")
                print(f"   Issue: {result['issue']}")
                print(f"   Confidence: {confidence:.1%}")
                print(f"   Model: {data.get('model_used', 'Unknown')}")
            else:
                print(f"\n{i}. Query: {query}")
                print(f"   Error: {data.get('error')}")
                
        except Exception as e:
            print(f"\n{i}. Query: {query}")
            print(f"   Connection Error: {e}")
    
    print("\n" + "=" * 50)
    print("✅ Test completed!")

if __name__ == "__main__":
    test_ai_system()