import React, { useState } from 'react';
import { BrewProvider, useBrew } from './context/BrewContext.jsx';
import { LayoutShell } from './components/LayoutShell.jsx';
import { ProfileDashboard } from './components/ProfileDashboard.jsx';
import { WaterChemistryView } from './components/WaterChemistryView.jsx';
import { GristCalculatorView } from './components/GristCalculatorView.jsx';
import { HopsCalculatorView } from './components/HopsCalculatorView.jsx';
import { ProcessGuideView } from './components/ProcessGuideView.jsx';
import { BrewDayModeView } from './components/BrewDayModeView.jsx';
import { SavedRecipesView } from './components/SavedRecipesView.jsx';
import { BrewSheetModal } from './components/BrewSheetModal.jsx';

function ActiveModule() {
  const { activeTab } = useBrew();

  switch (activeTab) {
    case 'water':
      return <WaterChemistryView />;
    case 'grist':
      return <GristCalculatorView />;
    case 'hops':
      return <HopsCalculatorView />;
    case 'process':
      return <ProcessGuideView />;
    case 'brewday':
      return <BrewDayModeView />;
    case 'saved':
      return <SavedRecipesView />;
    case 'master':
    default:
      return <ProfileDashboard />;
  }
}

export default function App() {
  const [brewSheetOpen, setBrewSheetOpen] = useState(false);

  return (
    <BrewProvider>
      <LayoutShell onOpenBrewSheet={() => setBrewSheetOpen(true)}>
        <ActiveModule />
      </LayoutShell>
      <BrewSheetModal open={brewSheetOpen} onClose={() => setBrewSheetOpen(false)} />
    </BrewProvider>
  );
}
