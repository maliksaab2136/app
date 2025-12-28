from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime
import requests
import re

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Define Models
class LoginRequest(BaseModel):
    email: str
    password: str

class LoginResponse(BaseModel):
    success: bool
    user_id: str
    email: str

class PreferencesRequest(BaseModel):
    user_id: str
    building: List[str]
    role: str

class PreferencesResponse(BaseModel):
    success: bool
    message: str

class Signal(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    skill_name: str
    category: str
    frequency: float
    frustration: float
    pay_intent: float
    context: str
    verdict: str

# Mock Authentication
@api_router.post("/auth/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    """Mock authentication - accepts any email/password"""
    if not request.email or not request.password:
        raise HTTPException(status_code=400, detail="Email and password required")
    
    # Generate a mock user ID
    user_id = str(uuid.uuid4())
    
    # Store user in database
    user_data = {
        "_id": user_id,
        "email": request.email,
        "created_at": datetime.utcnow()
    }
    
    # Check if user exists
    existing_user = await db.users.find_one({"email": request.email})
    if existing_user:
        user_id = existing_user["_id"]
    else:
        await db.users.insert_one(user_data)
    
    return LoginResponse(
        success=True,
        user_id=user_id,
        email=request.email
    )

# Save Preferences
@api_router.post("/preferences", response_model=PreferencesResponse)
async def save_preferences(request: PreferencesRequest):
    """Save user preferences from onboarding"""
    preferences_data = {
        "user_id": request.user_id,
        "building": request.building,
        "role": request.role,
        "updated_at": datetime.utcnow()
    }
    
    # Update or insert preferences
    await db.preferences.update_one(
        {"user_id": request.user_id},
        {"$set": preferences_data},
        upsert=True
    )
    
    return PreferencesResponse(
        success=True,
        message="Preferences saved successfully"
    )

# Hybrid Data Engine - Reddit + Fallback
class SignalRepository:
    """Repository for fetching and analyzing trending signals"""
    
    FALLBACK_DATA = [
        {
            "skill_name": "Supabase Auth",
            "category": "SaaS Tool",
            "frequency": 0.7,
            "frustration": 0.9,
            "pay_intent": 0.4,
            "context": "Row Level Security is confusing for beginners."
        },
        {
            "skill_name": "Flutter Web SEO",
            "category": "Web Dev",
            "frequency": 0.6,
            "frustration": 0.8,
            "pay_intent": 0.6,
            "context": "Google still can't crawl my app properly."
        },
        {
            "skill_name": "Stripe Webhooks",
            "category": "FinTech",
            "frequency": 0.5,
            "frustration": 0.5,
            "pay_intent": 0.9,
            "context": "I'd pay for a tool that debugs webhooks automatically."
        },
        {
            "skill_name": "Cold Emailing",
            "category": "SaaS",
            "frequency": 0.4,
            "frustration": 0.3,
            "pay_intent": 0.2,
            "context": "Open rates are dropping."
        }
    ]
    
    @staticmethod
    def analyze_text(text: str) -> dict:
        """Analyze text for frustration and pay intent keywords"""
        text_lower = text.lower()
        
        # Frustration keywords
        frustration_keywords = ['hate', 'stuck', 'fail', 'frustrat', 'annoying', 'terrible', 'broken', 'bug', 'error', 'crash', 'slow', 'awful']
        frustration_count = sum(1 for keyword in frustration_keywords if keyword in text_lower)
        
        # Pay intent keywords
        pay_keywords = ['pay', 'buy', 'pricing', 'subscription', 'worth', 'invest', 'money', 'cost', 'price', 'purchase']
        pay_count = sum(1 for keyword in pay_keywords if keyword in text_lower)
        
        # Calculate scores (normalized)
        frustration_score = min(frustration_count * 0.3, 1.0)
        pay_score = min(pay_count * 0.4, 1.0)
        
        return {
            'frustration': frustration_score,
            'pay_intent': pay_score
        }
    
    @staticmethod
    def extract_skill_mentions(text: str) -> List[dict]:
        """Extract potential skill/tool mentions from text"""
        # Common tech/tool patterns
        tools = [
            'stripe', 'supabase', 'firebase', 'mongodb', 'postgres', 'redis',
            'react', 'flutter', 'nextjs', 'nodejs', 'python', 'javascript',
            'aws', 'azure', 'gcp', 'docker', 'kubernetes',
            'auth0', 'clerk', 'oauth', 'jwt', 'webhooks', 'api',
            'seo', 'analytics', 'email', 'payment'
        ]
        
        text_lower = text.lower()
        found_tools = []
        
        for tool in tools:
            if tool in text_lower:
                found_tools.append(tool)
        
        return found_tools
    
    @staticmethod
    async def fetch_from_reddit() -> List[dict]:
        """Try to fetch real data from Reddit"""
        try:
            url = "https://www.reddit.com/r/startups/new.json?limit=25"
            headers = {
                'User-Agent': 'TrendForge_Student_App_v1'
            }
            
            response = requests.get(url, headers=headers, timeout=10)
            response.raise_for_status()
            
            data = response.json()
            posts = data.get('data', {}).get('children', [])
            
            # Analyze posts
            signals = {}
            
            for post in posts:
                post_data = post.get('data', {})
                title = post_data.get('title', '')
                selftext = post_data.get('selftext', '')
                combined_text = f"{title} {selftext}"
                
                # Analyze text
                scores = SignalRepository.analyze_text(combined_text)
                tools = SignalRepository.extract_skill_mentions(combined_text)
                
                # Aggregate by tool
                for tool in tools:
                    if tool not in signals:
                        signals[tool] = {
                            'skill_name': tool.title(),
                            'category': 'SaaS Tool',
                            'frequency': 0,
                            'frustration': 0,
                            'pay_intent': 0,
                            'contexts': []
                        }
                    
                    signals[tool]['frequency'] += 1
                    signals[tool]['frustration'] += scores['frustration']
                    signals[tool]['pay_intent'] += scores['pay_intent']
                    
                    # Store context snippet
                    context_snippet = title[:100]
                    if context_snippet not in signals[tool]['contexts']:
                        signals[tool]['contexts'].append(context_snippet)
            
            # Normalize and convert to list
            result = []
            for tool, data in signals.items():
                count = data['frequency']
                if count > 0:
                    result.append({
                        'skill_name': data['skill_name'],
                        'category': data['category'],
                        'frequency': min(count / 10, 1.0),  # Normalize
                        'frustration': min(data['frustration'] / count, 1.0),
                        'pay_intent': min(data['pay_intent'] / count, 1.0),
                        'context': data['contexts'][0] if data['contexts'] else 'Discussion found on Reddit'
                    })
            
            # Sort by frustration
            result.sort(key=lambda x: x['frustration'], reverse=True)
            
            # Return top 10
            return result[:10] if result else None
            
        except Exception as e:
            logger.error(f"Reddit API failed: {str(e)}")
            return None
    
    @staticmethod
    def calculate_verdict(frustration: float, frequency: float, pay_intent: float) -> str:
        """Calculate verdict badge based on scores"""
        if frustration > 0.7 and frequency > 0.5:
            return "Build Solution"
        elif pay_intent > 0.7:
            return "Learn This"
        else:
            return "Crowded"
    
    @staticmethod
    async def get_signals() -> List[dict]:
        """Get signals with try-real-else-fake architecture"""
        # Plan A: Try Reddit
        reddit_data = await SignalRepository.fetch_from_reddit()
        
        if reddit_data and len(reddit_data) > 0:
            logger.info("Using real Reddit data")
            data_source = reddit_data
        else:
            logger.info("Using fallback mock data")
            data_source = SignalRepository.FALLBACK_DATA
        
        # Add verdict to each signal
        signals = []
        for item in data_source:
            verdict = SignalRepository.calculate_verdict(
                item['frustration'],
                item['frequency'],
                item['pay_intent']
            )
            signals.append({
                **item,
                'verdict': verdict,
                'id': str(uuid.uuid4())
            })
        
        return signals

# Get Signals Endpoint
@api_router.get("/signals", response_model=List[Signal])
async def get_signals(user_id: Optional[str] = None):
    """Get trending signals (pain points) with filtering"""
    signals_data = await SignalRepository.get_signals()
    
    # TODO: Filter based on user preferences if user_id provided
    
    return [Signal(**signal) for signal in signals_data]

# Health check
@api_router.get("/")
async def root():
    return {"message": "TrendForge API is running", "version": "1.0.0"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
