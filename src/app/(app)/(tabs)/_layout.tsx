import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';

import { MainMenu, mainTabs } from '@/features/navigation';

/**
 * Pestañas principales con la barra de Figma. La `TabList` declara las rutas y queda oculta:
 * la barra visible es `MainMenu`, con sus propios `TabTrigger`.
 */
export default function TabsLayout() {
  return (
    <Tabs>
      <TabSlot />
      <TabList style={{ display: 'none' }}>
        {mainTabs.map((tab) => (
          <TabTrigger key={tab.name} name={tab.name} href={tab.href} />
        ))}
      </TabList>
      <MainMenu />
    </Tabs>
  );
}
