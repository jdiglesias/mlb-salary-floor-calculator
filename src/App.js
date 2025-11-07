import React, { useState, useMemo } from 'react';
import './App.css';

function InputFormatted(props) {
  const {
    onFocus: onFocusOuter,
    onBlur: onBlurOuter,
    value: valueOuter,
    format,
    ...restOfProps
  } = props;

  const [focused, setFocused] = useState(false);

  const onFocus = ev => {
    setFocused(true);
    onFocusOuter?.(ev);
  };

  const onBlur = ev => {
    setFocused(false);
    // this prevents the string "NaN" from being set as the input value
    // an invalid number, i.e. NaN is always shown as an empty string
    const value = isNaN(ev.target.valueAsNumber) ? '' : ev.target.valueAsNumber;
    ev.target.value = String(value);
    onBlurOuter?.(ev);
  };

  const value = useMemo(() => {
    if (valueOuter === '') return '';
    if (focused) return valueOuter;
    // the formatting takes place here by calling the prop function format
    return format(valueOuter);
  }, [focused, valueOuter, format]);

  // the essential bit
  const type = focused ? 'number' : 'text';

  // shows the numeric keyboard when focusing the input on a mobile phone
  // important for a good UX
  const inputMode = 'numeric';

  return (
    <input
      {...restOfProps}
      onBlur={onBlur}
      onFocus={onFocus}
      type={type}
      inputMode={inputMode}
      value={value}
    />
  );
}

const payrolls = [350024106, 341803011, 304091683, 290240191, 255230405, 232140003, 226026491, 217723651, 216825239, 211270073, 206420995, 200058855, 178312152, 177424443, 164346493, 158571377, 155542361, 132530058, 131152698, 129425732, 125825786, 121018720, 119036486, 109465924, 100065946, 87629788, 84423338, 78510763, 78384241, 67794627];
const teams = ['LAD', 'NYM', 'NYY', 'PHI', 'TOR', 'HOU', 'TEX', 'ATL', 'SD', 'CHC', 'LAA', 'BOS', 'SF', 'ARI', 'SEA', 'BAL', 'DET', 'KC', 'STL', 'MIN', 'COL', 'MIL', 'CIN', 'WSH', 'CLE', 'TB', 'PIT', 'CHW', 'ATH', 'MIA'];
const logoFiles = ['mlb_lad.png', 'mlb_nym.png', 'mlb_nyy.png', 'mlb_phi.png', 'mlb_tor.png', 'mlb_hou.png', 'mlb_tex.png', 'mlb_atl.png', 'mlb_sd.png', 'mlb_chc.png', 'mlb_laa.png', 'mlb_bos.png', 'mlb_sf.png', 'mlb_ari.png', 'mlb_sea.png', 'mlb_bal.png', 'mlb_det.png', 'mlb_kc.png', 'mlb_stl.png', 'mlb_min.png', 'mlb_col.png', 'mil.png', 'mlb_cin.png', 'mlb_wsh.png', 'mlb_cle.png', 'mlb_tb.png', 'mlb_pit.png', 'mlb_chw.png', 'ath_2025.png', 'mlb_mia.png'];
const avgPayroll = payrolls.reduce((a, b) => a + b, 0) / payrolls.length;
console.log(`Average MLB Payroll 2025: $${avgPayroll.toLocaleString()}`);

const formatter = new Intl.NumberFormat(undefined, {
  useGrouping: true,
});

function App() {
  const [cap, setCap] = useState(255000000);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  
  // Calculate minimum possible cap (highest payroll)
  const minCap = Math.max(...payrolls);

  const dollarsOverCap = (cap) => {
    let dollars = 0;
    for(let payroll of payrolls){
      if(payroll > cap){
        dollars += payroll - cap;
      }
    }
    return dollars;
  };

  const dollarsUnderFloor = (floor) => {
    let dollars = 0;
    for(let payroll of payrolls){
      if(payroll < floor){
        dollars += floor - payroll;
      }
    }
    return dollars;
  };

  const findEqualFloor = (cap) => {
    let floorGuess = 100000000;
    const overCap = dollarsOverCap(cap);
    let underFloor = dollarsUnderFloor(floorGuess);
    let capFloorDiff = overCap - underFloor;

    const acceptableDiff = 1;
    let floorAdjustment = 1000000;
    while(Math.abs(capFloorDiff) > acceptableDiff){
      const overShoot = Math.sign(capFloorDiff) != Math.sign(floorAdjustment);
      if(overShoot) floorAdjustment *= -0.5;
      floorGuess += floorAdjustment;
      underFloor = dollarsUnderFloor(floorGuess);
      capFloorDiff = overCap - underFloor;
    }
    return floorGuess;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);
    
    if (cap >= minCap) {
      setError(`Salary cap of $${cap.toLocaleString()} has no effect since it's above the highest payroll ($${minCap.toLocaleString()}). No salary floor needed.`);
      setResult(null);
      return;
    }
    
    const equalFloor = findEqualFloor(cap);
    const floorRounded = Math.round(equalFloor);

    if (cap < avgPayroll) {
      setError(`This salary cap is below the average MLB payroll in 2025 of $${Math.round(avgPayroll).toLocaleString()}.  This guarantees that the overall payrolls will decrease, which is not dollar neutral.`);
      setResult(null);
      return;
    }
    
    // Calculate team impacts
    const teamImpacts = teams.map((team, index) => {
      const payroll = payrolls[index];
      let impact = 'No change';
      let amount = 0;
      
      if (payroll > cap) {
        impact = 'Reduce salary';
        amount = payroll - cap;
      } else if (payroll < floorRounded) {
        impact = 'Increase salary';
        amount = floorRounded - payroll;
      }
      
      return {
        team,
        payroll,
        impact,
        amount
      };
    });
    
    setResult({
      cap: cap,
      floor: floorRounded,
      dollarsOver: dollarsOverCap(cap),
      dollarsUnder: dollarsUnderFloor(floorRounded),
      teamImpacts
    });
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>MLB Salary Floor Calculator</h1>
        <p>In 2027, Major League Baseball is due for a new collective bargaining agreement. The owners want a salary cap, the players don't. The most common solution is a salary floor that can make low payroll teams spend more and keep the players happy.</p>
        <p>This calculator estimates a salary floor for your proposed salary cap that will keep the total amount of money spent on players constant, so you can come up with your own solution to avoid a lockout.</p>
        <p>Based on 2025 payrolls, from <a href="https://www.spotrac.com/mlb/payroll/_/year/2025" target="_blank" rel="noopener noreferrer">Spotrac</a></p>
      </header>
      
      <main>
        <form onSubmit={handleSubmit} className="calculator-form">
          <div className="form-group">
            <label htmlFor="cap">Proposed Salary Cap</label>
            <div className="input-with-dollar">
              <span className="dollar-sign">$</span>
              <InputFormatted
                id="cap"
                value={cap}
                onChange={(e) => setCap(isNaN(e.target.valueAsNumber) ? '' : e.target.valueAsNumber)}
                format={formatter.format}
                required
              />
            </div>
          </div>
          <button type="submit">Calculate Floor</button>
        </form>

        {error && (
          <div className="error">
            <p>{error}</p>
          </div>
        )}

        {result && (
          <div className="result">
            <p>
              For a salary cap of <strong>${result.cap.toLocaleString()}</strong>, 
              the overall dollar neutral salary floor is <strong>${result.floor.toLocaleString()}</strong>.
            </p>
            
            <div className="team-impacts">
              <div className="team-columns">
                <div className="team-column">
                  <h4>Teams that must reduce salary</h4>
                  {result.teamImpacts.filter(t => t.impact === 'Reduce salary').map(team => (
                    <div key={team.team} className="team-item reduce">
                      <div className="team-info">
                        <img 
                          src={`https://d1dglpr230r57l.cloudfront.net/images/thumb/${logoFiles[teams.indexOf(team.team)]}`} 
                          alt={team.team} 
                          className="team-logo"
                        />
                        <span className="team-name">{team.team}</span>
                      </div>
                      <span className="team-amount">-${team.amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
                
                <div className="team-column">
                  <h4>Teams that must increase salary</h4>
                  {result.teamImpacts.filter(t => t.impact === 'Increase salary').map(team => (
                    <div key={team.team} className="team-item increase">
                      <div className="team-info">
                        <img 
                          src={`https://d1dglpr230r57l.cloudfront.net/images/thumb/${logoFiles[teams.indexOf(team.team)]}`} 
                          alt={team.team} 
                          className="team-logo"
                        />
                        <span className="team-name">{team.team}</span>
                      </div>
                      <span className="team-amount">+${team.amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
                
                <div className="team-column">
                  <h4>Teams with no required change</h4>
                  {result.teamImpacts.filter(t => t.impact === 'No change').map(team => (
                    <div key={team.team} className="team-item no-change">
                      <div className="team-info">
                        <img 
                          src={`https://d1dglpr230r57l.cloudfront.net/images/thumb/${logoFiles[teams.indexOf(team.team)]}`} 
                          alt={team.team} 
                          className="team-logo"
                        />
                        <span className="team-name">{team.team}</span>
                      </div>
                      <span className="team-amount">${team.payroll.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
      
      <footer style={{ textAlign: 'center', marginTop: '40px', fontSize: '0.8em', color: '#666' }}>
        Made by <a href="https://github.com/jdiglesias" target="_blank" rel="noopener noreferrer" style={{ color: '#007cba', textDecoration: 'none' }}>Juan Iglesias</a>
      </footer>
    </div>
  );
}

export default App;
