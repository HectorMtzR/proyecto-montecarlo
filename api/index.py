from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import numpy as np

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class SimulationRequest(BaseModel):
    initialPrice: float
    volatility: float  # En porcentaje (ej. 0.02 para 2%)
    days: int
    simulations: int

@app.post("/api/simulate")
def run_simulation(req: SimulationRequest):
    # Validaciones de seguridad
    if req.simulations > 10000:
        raise HTTPException(status_code=400, detail="Máximo 10,000 simulaciones")
    if req.days > 365:
        raise HTTPException(status_code=400, detail="Máximo 365 días")

    # 1. Configuración de Montecarlo con NumPy (Vectorizado = Ultra rápido)
    dt = 1  # Paso de tiempo (1 día)
    # Generamos retornos aleatorios normales: N(0, volatilidad)
    # shape = (días, simulaciones)
    daily_returns = np.random.normal(0, req.volatility, (req.days, req.simulations))
    
    # 2. Construir caminos de precios
    # Precio_hoy = Precio_ayer * (1 + retorno)
    price_paths = np.zeros((req.days + 1, req.simulations))
    price_paths[0] = req.initialPrice
    
    # Acumulamos los retornos
    for t in range(1, req.days + 1):
        price_paths[t] = price_paths[t-1] * (1 + daily_returns[t-1])

    # 3. Análisis Estadístico (Usando TODAS las simulaciones)
    final_prices = price_paths[-1] # Última fila
    expected_value = np.mean(final_prices)
    worst_case = np.percentile(final_prices, 5) # Percentil 5% (Pésimo escenario)
    best_case = np.percentile(final_prices, 95) # Percentil 95% (Mejor escenario)

    # Cálculo del VaR (Value at Risk) al 95% de confianza
    # ¿Cuánto dinero estoy 95% seguro que NO perderé? 
    # O dicho de otra forma: La pérdida máxima esperada en el 5% de los peores casos.
    var_95 = req.initialPrice - worst_case

    # 4. Preparar datos para Gráfica (Muestreo + Promedio)
    # Solo enviamos 50 caminos para que el frontend no explote
    display_limit = 50 
    subset_paths = price_paths[:, :display_limit]
    
    chart_data = []
    for day in range(req.days + 1):
        row = {
            "day": day,
            "mean": float(np.mean(price_paths[day])), # Promedio de TODOS
            # Agregamos dinámicamente las simulaciones de muestra
        }
        for i in range(display_limit):
            row[f"sim_{i}"] = float(subset_paths[day][i])
        chart_data.append(row)

    return {
        "metrics": {
            "expected_price": float(expected_value),
            "worst_case_5p": float(worst_case),
            "best_case_95p": float(best_case),
            "var_95": float(var_95),
            "risk_percentage": float((var_95 / req.initialPrice) * 100)
        },
        "chart_data": chart_data
    }