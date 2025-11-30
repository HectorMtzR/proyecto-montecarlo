import React, { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { TrendingUp, AlertTriangle, DollarSign, Activity } from 'lucide-react';
import './Montecarlo.css';

function App() {
  const [inputs, setInputs] = useState({
    initialPrice: 100,
    volatility: 0.02, // 2% diario
    days: 30,
    simulations: 1000
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const runSimulation = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inputs)
      });
      const data = await res.json();
      setResult(data);
    } catch (err) {
      alert("Error conectando al backend");
    }
    setLoading(false);
  };

  return (
    <div className="dashboard">
      <header className="header">
        <h1>🔮 Monte Carlo Risk Simulator</h1>
      </header>

      <div className="main-grid">
        {/* Panel Izquierdo: Controles */}
        <div className="controls-card">
          <h2>Parámetros de Riesgo</h2>
          
          <div className="form-group">
            <label>Precio Inicial ($)</label>
            <input type="number" value={inputs.initialPrice} 
              onChange={e => setInputs({...inputs, initialPrice: Number(e.target.value)})} 
            />
          </div>

          <div className="form-group">
            <label>Volatilidad Diaria (0.01 - 0.1)</label>
            <input type="number" step="0.01" value={inputs.volatility} 
              onChange={e => setInputs({...inputs, volatility: Number(e.target.value)})} 
            />
            <small>0.02 = 2% movimiento diario aprox.</small>
          </div>

          <div className="form-group">
            <label>Días a Proyectar</label>
            <input type="number" max="365" value={inputs.days} 
              onChange={e => setInputs({...inputs, days: Number(e.target.value)})} 
            />
          </div>

          <div className="form-group">
            <label>Simulaciones (Max 10,000)</label>
            <input type="number" max="10000" value={inputs.simulations} 
              onChange={e => setInputs({...inputs, simulations: Number(e.target.value)})} 
            />
          </div>

          <button className="btn-simulate" onClick={runSimulation} disabled={loading}>
            {loading ? 'Simulando...' : 'Correr Montecarlo'}
          </button>
        </div>

        {/* Panel Derecho: Resultados */}
        <div className="results-area">
          {result && (
            <>
              {/* Tarjetas de KPI */}
              <div className="kpi-grid">
                <div className="kpi-card danger">
                  <div className="kpi-icon"><AlertTriangle size={20} /></div>
                  <div>
                    <h3>VaR (95% Confianza)</h3>
                    <p>-${result.metrics.var_95.toFixed(2)}</p>
                    <small>Máxima pérdida esperada</small>
                  </div>
                </div>

                <div className="kpi-card success">
                  <div className="kpi-icon"><TrendingUp size={20} /></div>
                  <div>
                    <h3>Mejor Caso (P95)</h3>
                    <p>${result.metrics.best_case_95p.toFixed(2)}</p>
                  </div>
                </div>

                <div className="kpi-card neutral">
                  <div className="kpi-icon"><Activity size={20} /></div>
                  <div>
                    <h3>Precio Esperado</h3>
                    <p>${result.metrics.expected_price.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              {/* Gráfica */}
              <div className="chart-container">
                <h3>Proyección de {inputs.simulations} escenarios</h3>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={result.chart_data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                    <XAxis dataKey="day" label={{ value: 'Días', position: 'insideBottom', offset: -5 }} />
                    <YAxis domain={['auto', 'auto']} />
                    <Tooltip contentStyle={{ backgroundColor: '#fff', borderRadius: '8px' }} itemStyle={{ color: '#333' }} labelStyle={{color: '#666'}}/>
                    
                    {/* Renderizamos las 50 lineas "espagueti" tenues */}
                    {Object.keys(result.chart_data[0])
                      .filter(key => key.startsWith('sim_'))
                      .map((key, index) => (
                        <Line 
                          key={key} 
                          type="monotone" 
                          dataKey={key} 
                          stroke="#8884d8" 
                          strokeWidth={1} 
                          dot={false} 
                          opacity={0.15} // Transparencia alta para efecto fondo
                        />
                      ))
                    }

                    {/* Línea Promedio Destacada */}
                    <Line type="monotone" dataKey="mean" stroke="#ff7300" strokeWidth={3} dot={false} name="Promedio" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
          {!result && !loading && (
            <div className="empty-state">
              <DollarSign size={48} color="#ccc" />
              <p>Configura los parámetros y ejecuta la simulación</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;