"""
Seed script: populates MongoDB with mock hospitals, ambulances,
medicines, and pharmacies for Telangana/AP region.
Run once: python seed/seed_data.py
"""

import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
import os

load_dotenv()
MONGO_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017/jeevan")

HOSPITALS = [
    {
        "name": "Government General Hospital Warangal",
        "address": "Hanamkonda, Warangal, Telangana 506001",
        "phone": "0870-2577777",
        "location": {"lat": 17.9974, "lng": 79.5881},
        "specialties": ["General Physician", "Gynecologist", "Pediatrician", "Orthopedic", "Cardiologist"],
        "has_emergency": True,
        "has_ambulance": True,
        "active": True,
        "type": "government",
    },
    {
        "name": "Kakatiya Medical College Hospital",
        "address": "KMC, Warangal, Telangana 506007",
        "phone": "0870-2440006",
        "location": {"lat": 18.0066, "lng": 79.5778},
        "specialties": ["General Physician", "Neurologist", "Cardiologist", "Nephrologist"],
        "has_emergency": True,
        "has_ambulance": True,
        "active": True,
        "type": "government",
    },
    {
        "name": "Primary Health Centre Narsampet",
        "address": "Narsampet, Warangal Rural, Telangana 506132",
        "phone": "08719-252040",
        "location": {"lat": 17.9282, "lng": 79.8942},
        "specialties": ["General Physician", "Pediatrician"],
        "has_emergency": False,
        "has_ambulance": False,
        "active": True,
        "type": "phc",
    },
    {
        "name": "Community Health Centre Mahabubabad",
        "address": "Mahabubabad, Telangana 506101",
        "phone": "08716-222345",
        "location": {"lat": 17.5975, "lng": 80.0017},
        "specialties": ["General Physician", "Gynecologist"],
        "has_emergency": True,
        "has_ambulance": False,
        "active": True,
        "type": "chc",
    },
    {
        "name": "Yashoda Hospital Karimnagar",
        "address": "Karimnagar, Telangana 505001",
        "phone": "0878-2244444",
        "location": {"lat": 18.4386, "lng": 79.1288},
        "specialties": ["Cardiologist", "Neurologist", "Orthopedic", "General Physician"],
        "has_emergency": True,
        "has_ambulance": True,
        "active": True,
        "type": "private",
    },
    {
        "name": "Government Hospital Khammam",
        "address": "Khammam, Telangana 507001",
        "phone": "08742-222888",
        "location": {"lat": 17.2473, "lng": 80.1514},
        "specialties": ["General Physician", "Gynecologist", "Orthopedic", "Pediatrician"],
        "has_emergency": True,
        "has_ambulance": True,
        "active": True,
        "type": "government",
    },
    {
        "name": "PHC Eturnagaram",
        "address": "Eturnagaram, Mulug, Telangana 506172",
        "phone": "08718-252111",
        "location": {"lat": 18.3742, "lng": 80.1203},
        "specialties": ["General Physician"],
        "has_emergency": False,
        "has_ambulance": False,
        "active": True,
        "type": "phc",
    },
    {
        "name": "RIMS Hospital Nizamabad",
        "address": "Nizamabad, Telangana 503001",
        "phone": "08462-222999",
        "location": {"lat": 18.6726, "lng": 78.0941},
        "specialties": ["General Physician", "Cardiologist", "Gynecologist", "Pediatrician", "Dermatologist"],
        "has_emergency": True,
        "has_ambulance": True,
        "active": True,
        "type": "government",
    },
]

AMBULANCES = [
    {
        "vehicle_number": "TS09EA1234",
        "driver_name": "Raju Yadav",
        "driver_phone": "9876543210",
        "type": "Advanced Life Support",
        "status": "available",
        "location": {"lat": 17.9800, "lng": 79.5900},
        "current_location_name": "Warangal Bus Stand",
    },
    {
        "vehicle_number": "TS09EB5678",
        "driver_name": "Suresh Kumar",
        "driver_phone": "9876543211",
        "type": "Basic",
        "status": "available",
        "location": {"lat": 18.0100, "lng": 79.5700},
        "current_location_name": "Hanamkonda",
    },
    {
        "vehicle_number": "TS09EC9012",
        "driver_name": "Venkat Reddy",
        "driver_phone": "9876543212",
        "type": "Basic",
        "status": "available",
        "location": {"lat": 17.9300, "lng": 79.8900},
        "current_location_name": "Narsampet",
    },
    {
        "vehicle_number": "TS09ED3456",
        "driver_name": "Mahesh Babu",
        "driver_phone": "9876543213",
        "type": "Advanced Life Support",
        "status": "available",
        "location": {"lat": 17.6000, "lng": 80.0100},
        "current_location_name": "Mahabubabad",
    },
    {
        "vehicle_number": "TS09EE7890",
        "driver_name": "Prasad Goud",
        "driver_phone": "9876543214",
        "type": "Basic",
        "status": "dispatched",
        "location": {"lat": 18.4400, "lng": 79.1300},
        "current_location_name": "Karimnagar",
    },
]

MEDICINES = [
    {"generic_name": "Paracetamol", "branded_name": "Calpol", "generic_price": 1.5, "branded_price": 12.0, "available_at": ["Jan Aushadhi Kendra Warangal", "MedPlus"]},
    {"generic_name": "Ibuprofen", "branded_name": "Brufen", "generic_price": 3.0, "branded_price": 25.0, "available_at": ["Jan Aushadhi Kendra Warangal"]},
    {"generic_name": "ORS", "branded_name": "Electral", "generic_price": 5.0, "branded_price": 18.0, "available_at": ["Jan Aushadhi Kendra Warangal", "Apollo Pharmacy"]},
    {"generic_name": "Metformin", "branded_name": "Glucophage", "generic_price": 2.0, "branded_price": 30.0, "available_at": ["Jan Aushadhi Kendra Warangal"]},
    {"generic_name": "Amlodipine", "branded_name": "Norvasc", "generic_price": 1.8, "branded_price": 45.0, "available_at": ["Jan Aushadhi Kendra Karimnagar"]},
    {"generic_name": "Aspirin", "branded_name": "Ecosprin", "generic_price": 1.0, "branded_price": 15.0, "available_at": ["Jan Aushadhi Kendra Warangal", "MedPlus"]},
    {"generic_name": "Atorvastatin", "branded_name": "Lipitor", "generic_price": 3.5, "branded_price": 60.0, "available_at": ["Jan Aushadhi Kendra Warangal"]},
    {"generic_name": "Iron-Folic Acid", "branded_name": "Feronia-XT", "generic_price": 1.2, "branded_price": 20.0, "available_at": ["Jan Aushadhi Kendra Warangal", "Jan Aushadhi Kendra Khammam"]},
    {"generic_name": "Calcium", "branded_name": "Shelcal", "generic_price": 2.5, "branded_price": 35.0, "available_at": ["Jan Aushadhi Kendra Warangal"]},
    {"generic_name": "Multivitamin", "branded_name": "Supradyn", "generic_price": 2.0, "branded_price": 40.0, "available_at": ["Jan Aushadhi Kendra Nizamabad", "Apollo Pharmacy"]},
    {"generic_name": "Zinc", "branded_name": "Zincovit", "generic_price": 1.5, "branded_price": 22.0, "available_at": ["Jan Aushadhi Kendra Warangal"]},
    {"generic_name": "Glibenclamide", "branded_name": "Daonil", "generic_price": 1.0, "branded_price": 18.0, "available_at": ["Jan Aushadhi Kendra Karimnagar"]},
    {"generic_name": "Paracetamol Syrup", "branded_name": "Calpol Syrup", "generic_price": 8.0, "branded_price": 35.0, "available_at": ["Jan Aushadhi Kendra Warangal", "MedPlus"]},
]

PHARMACIES = [
    {"name": "Jan Aushadhi Kendra Warangal", "type": "jan_aushadhi", "phone": "9812345678", "location": {"lat": 17.9800, "lng": 79.5950}, "active": True},
    {"name": "Jan Aushadhi Kendra Karimnagar", "type": "jan_aushadhi", "phone": "9812345679", "location": {"lat": 18.4350, "lng": 79.1300}, "active": True},
    {"name": "Jan Aushadhi Kendra Khammam", "type": "jan_aushadhi", "phone": "9812345680", "location": {"lat": 17.2500, "lng": 80.1550}, "active": True},
    {"name": "Jan Aushadhi Kendra Nizamabad", "type": "jan_aushadhi", "phone": "9812345681", "location": {"lat": 18.6700, "lng": 78.0900}, "active": True},
    {"name": "MedPlus Warangal", "type": "private", "phone": "9812345682", "location": {"lat": 17.9850, "lng": 79.5920}, "active": True},
    {"name": "Apollo Pharmacy Warangal", "type": "private", "phone": "9812345683", "location": {"lat": 17.9900, "lng": 79.5860}, "active": True},
]

async def seed():
    client = AsyncIOMotorClient(MONGO_URI)
    db = client.jeevan

    # Clear existing seed data
    await db.hospitals.delete_many({})
    await db.ambulances.delete_many({})
    await db.medicines.delete_many({})
    await db.pharmacies.delete_many({})

    await db.hospitals.insert_many(HOSPITALS)
    await db.ambulances.insert_many(AMBULANCES)
    await db.medicines.insert_many(MEDICINES)
    await db.pharmacies.insert_many(PHARMACIES)

    # Create indexes
    await db.cases.create_index("created_at")
    await db.cases.create_index("status")
    await db.hospitals.create_index([("location", "2dsphere")])
    await db.ambulances.create_index("status")

    print(f"Seeded: {len(HOSPITALS)} hospitals, {len(AMBULANCES)} ambulances, "
          f"{len(MEDICINES)} medicines, {len(PHARMACIES)} pharmacies")
    client.close()

if __name__ == "__main__":
    asyncio.run(seed())
