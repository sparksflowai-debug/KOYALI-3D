import { KoyaliScene } from './components/three/KoyaliScene';
import { TopBar } from './components/ui/TopBar';
import { PlotDirectory } from './components/ui/PlotDirectory';
import { PropertyPanel } from './components/ui/PropertyPanel';
import { MiniMapAndCompass } from './components/ui/MiniMapAndCompass';
import { ModalsAndHUD } from './components/ui/ModalsAndHUD';

export default function App() {
  return (
    <main className="relative h-screen w-screen overflow-hidden bg-forest-950">
      <KoyaliScene />
      <TopBar />
      <PlotDirectory />
      <PropertyPanel />
      <MiniMapAndCompass />
      <ModalsAndHUD />
    </main>
  );
}
