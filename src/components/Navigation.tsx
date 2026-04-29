import { NavLink } from "react-router-dom";
import { UserMenu } from "./UserMenu";

export function Navigation() {
  return (
    <div className="border-b border-blue-200 bg-gradient-to-r from-white via-[#71c2ff]/15 to-[#71c2ff]/30">
      <div className="w-full px-4 sm:px-8 lg:px-12 py-4">
        <div className="flex items-start justify-between">
          <NavLink to="/" className="flex-shrink-0 mt-1">
            <img 
              src="/proactive-logo.png" 
              alt="ProActive Solutions USA, LLC" 
              className="h-12 w-auto drop-shadow-md"
            />
          </NavLink>
          
          <div className="flex-1 flex flex-col items-center gap-1">
            {/* Row 1: Main navigation tabs */}
            <div className="flex items-center justify-center gap-1">
              <NavLink 
                to="/financial2"
                style={({ isActive }) => ({
                  backgroundColor: isActive ? '#005596' : '#00B259',
                  color: 'white',
                })}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all hover:opacity-90 w-[90px]"
              >
                Financials
              </NavLink>
              <NavLink 
                to="/kpi"
                style={({ isActive }) => ({
                  backgroundColor: isActive ? '#005596' : '#00B259',
                  color: 'white',
                })}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all hover:opacity-90 w-[90px]"
              >
                KPI
              </NavLink>
              <NavLink 
                to="/sales"
                style={({ isActive }) => ({
                  backgroundColor: isActive ? '#005596' : '#00B259',
                  color: 'white',
                })}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all hover:opacity-90 w-[90px]"
              >
                Sales
              </NavLink>
              <NavLink 
                to="/inventory"
                style={({ isActive }) => ({
                  backgroundColor: isActive ? '#005596' : '#00B259',
                  color: 'white',
                })}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all hover:opacity-90 w-[90px]"
              >
                Inventory
              </NavLink>
            </div>

            {/* Row 2: Additional navigation tabs */}
            <div className="flex items-center justify-center gap-1">
              <NavLink 
                to="/production"
                style={({ isActive }) => ({
                  backgroundColor: isActive ? '#005596' : '#00B259',
                  color: 'white',
                })}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all hover:opacity-90 w-[90px]"
              >
                Production
              </NavLink>
              <NavLink 
                to="/ar-ap"
                style={({ isActive }) => ({
                  backgroundColor: isActive ? '#005596' : '#00B259',
                  color: 'white',
                })}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all hover:opacity-90 w-[90px]"
              >
                AR/AP
              </NavLink>
              <NavLink 
                to="/labor"
                style={({ isActive }) => ({
                  backgroundColor: isActive ? '#005596' : '#00B259',
                  color: 'white',
                })}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all hover:opacity-90 w-[90px]"
              >
                Labor
              </NavLink>
              <NavLink 
                to="/prowiki"
                style={({ isActive }) => ({
                  backgroundColor: isActive ? '#005596' : '#00B259',
                  color: 'white',
                })}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all hover:opacity-90 w-[90px]"
              >
                ProWiki
              </NavLink>
            </div>
          </div>
          
          {/* Right side: UserMenu only */}
          <div className="flex-shrink-0">
            <UserMenu />
          </div>
        </div>
      </div>
    </div>
  );
}
