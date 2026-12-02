from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional
import numpy as np
import requests
from fastapi import FastAPI
from pydantic import BaseModel, Field
from sklearn.linear_model import Ridge

app = FastAPI(title="SolarGuard ML & Weather Advisor", version="1.0.0")

GEO_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"


class LogItem(BaseModel):
    date: Optional[str] = None
    actualKwh: float = Field(default=0.0, ge=0)
    expectedKwh: float = Field(default=0.0, ge=0)
    irradiance: float = Field(default=5.2, ge=0)


class BillItem(BaseModel):
    monthLabel: Optional[str] = None
    billExportUnits: float = Field(default=0.0, ge=0)
    estimatedExportUnits: float = Field(default=0.0, ge=0)
    mismatchPct: Optional[float] = None
    isMismatch: bool = False
    billCreditAmount: float = Field(default=0.0, ge=0)


class PlantInfo(BaseModel):
    name: str = "Rooftop Solar Plant"
    systemSizeKw: float = Field(default=5.0, gt=0)
    performanceRatio: float = Field(default=0.8, gt=0, le=1.2)
    tariffRatePerUnit: float = Field(default=6.5, gt=0)
    location: Optional[str] = "Bhopal"


class AdviseRequest(BaseModel):
    question: str = ""
    plant: PlantInfo = Field(default_factory=PlantInfo)
    logs: List[LogItem] = Field(default_factory=list)
    bills: List[BillItem] = Field(default_factory=list)


def resolve_location(location_str: Optional[str]) -> Dict[str, Any]:
    query = (location_str or "Bhopal").strip()
    # Extract 6-digit Indian pincode if present
    digits = "".join(ch for ch in query if ch.isdigit())
    search_name = digits[:6] if len(digits) >= 6 else query.split(",")[0].strip() or "Bhopal"

    try:
        resp = requests.get(
            GEO_URL,
            params={"name": search_name, "count": 3, "language": "en", "format": "json"},
            timeout=3.0,
        )
        if resp.ok:
            results = resp.json().get("results") or []
            for item in results:
                if (item.get("country_code") or "").upper() == "IN":
                    return {
                        "name": item.get("name") or search_name,
                        "latitude": float(item["latitude"]),
                        "longitude": float(item["longitude"]),
                        "source": "open_meteo_geocoding",
                    }
            if results:
                first = results[0]
                return {
                    "name": first.get("name") or search_name,
                    "latitude": float(first["latitude"]),
                    "longitude": float(first["longitude"]),
                    "source": "open_meteo_geocoding",
                }
    except Exception:
        pass

    # Safe fallback: Bhopal, Madhya Pradesh, India
    return {
        "name": "Bhopal",
        "latitude": 23.2599,
        "longitude": 77.4126,
        "source": "default_bhopal_fallback",
    }


def fetch_tomorrow_weather(lat: float, lon: float) -> Dict[str, Any]:
    tomorrow_str = (datetime.now() + timedelta(days=1)).strftime("%Y-%m-%d")
    today_str = datetime.now().strftime("%Y-%m-%d")

    try:
        resp = requests.get(
            FORECAST_URL,
            params={
                "latitude": lat,
                "longitude": lon,
                "hourly": "shortwave_radiation,cloud_cover,precipitation_probability",
                "timezone": "Asia/Kolkata",
                "forecast_days": 2,
            },
            timeout=3.5,
        )
        if resp.ok:
            data = resp.json()
            hourly = data.get("hourly") or {}
            times = hourly.get("time") or []
            rad_list = hourly.get("shortwave_radiation") or []
            cloud_list = hourly.get("cloud_cover") or []
            rain_list = hourly.get("precipitation_probability") or []

            tmr_rads: List[float] = []
            tmr_clouds: List[float] = []
            tmr_rains: List[float] = []
            today_rads: List[float] = []
            peak_hours: List[str] = []

            for idx, t_str in enumerate(times):
                rad = float(rad_list[idx]) if idx < len(rad_list) and rad_list[idx] is not None else 0.0
                cld = float(cloud_list[idx]) if idx < len(cloud_list) and cloud_list[idx] is not None else 0.0
                rn = float(rain_list[idx]) if idx < len(rain_list) and rain_list[idx] is not None else 0.0

                if t_str.startswith(tomorrow_str):
                    tmr_rads.append(rad)
                    tmr_clouds.append(cld)
                    tmr_rains.append(rn)
                    # Peak solar hours typically 10:00 to 15:00 with good radiation
                    if "T10:00" <= t_str[10:] <= "T15:00" and rad >= 350:
                        hour_label = t_str[11:16]
                        peak_hours.append(hour_label)
                elif t_str.startswith(today_str):
                    today_rads.append(rad)

            # Convert hourly W/m^2 to daily kWh/m^2: sum(W/m^2 * 1h) / 1000
            tomorrow_kwh_m2 = round(sum(tmr_rads) / 1000.0, 2) if tmr_rads else 5.0
            today_kwh_m2 = round(sum(today_rads) / 1000.0, 2) if today_rads else 5.2
            avg_cloud = round(sum(tmr_clouds) / len(tmr_clouds), 1) if tmr_clouds else 25.0
            max_rain_prob = round(max(tmr_rains), 0) if tmr_rains else 10.0

            window_str = (
                f"{peak_hours[0]} – {peak_hours[-1]}"
                if len(peak_hours) >= 2
                else ("11:30 – 14:30" if tomorrow_kwh_m2 >= 3.5 else "11:00 – 13:30 (Limited Sun)")
            )

            return {
                "available": True,
                "date": tomorrow_str,
                "todayIrradianceKwhM2": today_kwh_m2,
                "tomorrowIrradianceKwhM2": tomorrow_kwh_m2,
                "avgCloudCoverPct": avg_cloud,
                "maxRainProbPct": max_rain_prob,
                "recommendedWindow": window_str,
            }
    except Exception:
        pass

    return {
        "available": False,
        "date": tomorrow_str,
        "todayIrradianceKwhM2": 5.2,
        "tomorrowIrradianceKwhM2": 5.0,
        "avgCloudCoverPct": 25.0,
        "maxRainProbPct": 15.0,
        "recommendedWindow": "11:30 – 14:30",
    }


def predict_tomorrow_kwh(plant: PlantInfo, logs: List[LogItem], tomorrow_irr: float) -> Dict[str, Any]:
    physics_kwh = round(
        max(0.0, plant.systemSizeKw * tomorrow_irr * plant.performanceRatio), 2
    )
    valid_pts = [
        (float(l.irradiance), float(l.actualKwh))
        for l in logs
        if (l.irradiance or 0) > 0 and (l.actualKwh or 0) >= 0
    ]

    if len(valid_pts) >= 3:
        x_arr = np.array([[irr, plant.systemSizeKw] for irr, _ in valid_pts], dtype=float)
        y_arr = np.array([act for _, act in valid_pts], dtype=float)
        if np.std(y_arr) > 1e-6:
            model = Ridge(alpha=1.0)
            model.fit(x_arr, y_arr)
            pred = float(model.predict([[tomorrow_irr, plant.systemSizeKw]])[0])
            return {
                "predictedTomorrowKwh": round(max(0.0, pred), 2),
                "physicsTomorrowKwh": physics_kwh,
                "modelUsed": "ridge_regression_on_plant_logs",
            }

    return {
        "predictedTomorrowKwh": physics_kwh,
        "physicsTomorrowKwh": physics_kwh,
        "modelUsed": "physics_baseline_fallback",
    }


def build_recommendations(
    plant: PlantInfo,
    logs: List[LogItem],
    bills: List[BillItem],
    weather: Dict[str, Any],
    prediction: Dict[str, Any],
) -> Dict[str, Any]:
    city = weather.get("city") or plant.location or "Bhopal"
    tmr_kwh = prediction["predictedTomorrowKwh"]
    tmr_irr = weather["tomorrowIrradianceKwhM2"]
    cloud_pct = weather["avgCloudCoverPct"]
    rain_prob = weather["maxRainProbPct"]
    window = weather["recommendedWindow"]

    # 1. Low output / service check from recent logs
    low_days = [
        l for l in logs if (l.expectedKwh or 0) > 0 and (l.actualKwh / l.expectedKwh) < 0.75
    ]
    service_needed = len(low_days) >= 2

    # 2. Soiling / cleaning check over up to 14 recent logs
    recent_14 = logs[:14]
    soiling_drop_pct = 0.0
    if len(recent_14) >= 2:
        oldest = float(recent_14[-1].actualKwh or 0)
        newest = float(recent_14[0].actualKwh or 0)
        if oldest > 0:
            soiling_drop_pct = round(((oldest - newest) / oldest) * 100.0, 1)

    cleaning_needed = soiling_drop_pct >= 8.0

    # 3. Billing / DISCOM summary
    mismatches = [b for b in bills if b.isMismatch]
    latest_bill = bills[0] if bills else None

    # Action items in plain language
    actions: List[str] = []

    # Appliance guidance based on tomorrow's weather
    if rain_prob >= 55 or cloud_pct >= 65 or tmr_kwh < plant.systemSizeKw * 2.5:
        actions.append(
            f"Appliance Tip: Kal {city} mein cloud cover ~{cloud_pct}% aur rain chance ~{rain_prob}% reh sakta hai (~{tmr_kwh} kWh expected). Washing machine, water pump ya heavy load aaj hi chala lein; kal heavy appliances kam rakhein."
        )
    else:
        actions.append(
            f"Appliance Tip: Kal {city} mein dhoop achhi rehne ka anuman hai (~{tmr_kwh} kWh expected at {tmr_irr} kWh/m²). Heavy appliances {window} ke peak solar slot mein chalayein."
        )

    # Cleaning vs rain guidance
    if cleaning_needed and rain_prob >= 50:
        actions.append(
            f"Cleaning vs Rain: Pichle logs mein ~{soiling_drop_pct}% output dip dikh raha hai, lekin kal baarish ka chance ~{rain_prob}% hai. Abhi paani se safai rok kar baarish ke baad panel check karein."
        )
    elif cleaning_needed:
        actions.append(
            f"Panel Cleaning: Output mein ~{soiling_drop_pct}% gradual dip dikh raha hai aur kal baarish kam hai. Kal subah dhoop tez hone se pehle panels saaf kar lein."
        )
    else:
        actions.append(
            "Panel Cleaning: Abhi sudden dust/soiling alert nahi hai; normal routine inspection rakhein."
        )

    # Service alert
    if service_needed:
        actions.append(
            f"Service Alert: {len(low_days)} dinon mein output expected ke 75% se kam raha hai. Shading, loose cable/MC4 connector ya inverter string issue ke liye technician se check karwayein."
        )

    # Billing & output plain explanation
    if latest_bill:
        status_txt = (
            f"mismatch ({abs(float(latest_bill.mismatchPct or 0)):.1f}%, jo 5% limit se zyada hai)"
            if latest_bill.isMismatch
            else "5% tolerance ke andar"
        )
        billing_note = (
            f"Billing & Output Guide: Aapka plant capacity ({plant.systemSizeKw} kW) aur PR ({plant.performanceRatio}) ke hisaab se bijli banata hai; jo units ghar mein turant use nahi hoti woh grid mein export hoti hain. Aapke latest bill ({latest_bill.monthLabel or 'Recent'}) mein billed export {latest_bill.billExportUnits} kWh vs estimated {latest_bill.estimatedExportUnits} kWh hai, jo {status_txt} hai. Kal kam solar generation ke din grid se import thoda badh sakta hai."
        )
    else:
        billing_note = (
            f"Billing & Output Guide: Solar panel jo extra bijli export karte hain, DISCOM bill mein uska credit/adjustment aata hai (5% mismatch tolerance ke saath). Behtar audit ke liye apna monthly DISCOM bill bhi Bill Audit card mein add karein."
        )

    summary_answer = " ".join(actions + [billing_note])

    return {
        "city": city,
        "summaryAnswer": summary_answer,
        "actions": actions,
        "billingExplanation": billing_note,
        "flags": {
            "serviceRecommended": service_needed,
            "cleaningRecommended": cleaning_needed,
            "lowSolarTomorrow": rain_prob >= 55 or cloud_pct >= 65,
            "billMismatchCount": len(mismatches),
        },
    }


@app.get("/health")
def health():
    return {"status": "ok", "service": "solarguard-ml-weather"}


@app.post("/advise")
def advise(req: AdviseRequest):
    loc = resolve_location(req.plant.location)
    weather = fetch_tomorrow_weather(loc["latitude"], loc["longitude"])
    weather["city"] = loc["name"]
    prediction = predict_tomorrow_kwh(req.plant, req.logs, weather["tomorrowIrradianceKwhM2"])
    rec = build_recommendations(req.plant, req.logs, req.bills, weather, prediction)

    return {
        "modelAvailable": True,
        "location": loc,
        "weather": weather,
        "prediction": prediction,
        "recommendation": rec,
    }