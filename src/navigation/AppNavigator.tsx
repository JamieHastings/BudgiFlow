import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { enableScreens } from 'react-native-screens';
import { NavigationContainer } from '@react-navigation/native';

enableScreens();
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { useUserStore } from '../store/userStore';
import { DashboardScreen } from '../screens/Dashboard/DashboardScreen';
import { BudgetBuilderScreen } from '../screens/BudgetBuilder/BudgetBuilderScreen';
import { ExpenseListScreen } from '../screens/ExpenseList/ExpenseListScreen';
import { ChatBudgetScreen } from '../screens/ChatBudget/ChatBudgetScreen';
import { AchievementsScreen } from '../screens/Achievements/AchievementsScreen';
import { MonthlySummaryScreen } from '../screens/MonthlySummary/MonthlySummaryScreen';
import { RemindersScreen } from '../screens/Reminders/RemindersScreen';
import { AICoachScreen } from '../screens/AICoach/AICoachScreen';
import { SavingsScreen } from '../screens/Savings/SavingsScreen';
import { OnboardingScreen } from '../screens/Onboarding/OnboardingScreen';
import { AccountInfoScreen } from '../screens/Account/AccountInfoScreen';
import { Colors, Typography } from '../constants/theme';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function TabIcon({ emoji, label, focused }: { emoji: string; label: string; focused: boolean }) {
  return (
    <View style={styles.tabIcon}>
      <Text style={{ fontSize: focused ? 26 : 22 }}>{emoji}</Text>
      <Text style={[
        styles.tabLabel,
        { color: focused ? Colors.primary : Colors.textMuted, fontWeight: focused ? '700' : '400' },
      ]}>
        {label}
      </Text>
    </View>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
      }}
    >
      <Tab.Screen
        name="Home"
        component={DashboardScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon emoji="🏠" label="Home" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Budget"
        component={BudgetBuilderScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon emoji="📊" label="Budget" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Expenses"
        component={ExpenseListScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon emoji="📝" label="Expenses" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Chat"
        component={ChatBudgetScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon emoji="💬" label="Chat" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="More"
        component={MoreStack}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon emoji="⭐" label="More" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
}

function MoreStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: Colors.surface },
        headerTintColor: Colors.text,
        headerTitleStyle: Typography.h4,
        }}
    >
      <Stack.Screen name="MoreMenu" component={MoreMenuScreen} options={{ title: 'More' }} />
      <Stack.Screen name="Achievements" component={AchievementsScreen} options={{ title: 'Achievements', headerShown: false }} />
      <Stack.Screen name="Summary" component={MonthlySummaryScreen} options={{ title: 'Monthly Summary', headerShown: false }} />
      <Stack.Screen name="Reminders" component={RemindersScreen} options={{ title: 'Reminders', headerShown: false }} />
      <Stack.Screen name="AICoach" component={AICoachScreen} options={{ title: 'AI Coach', headerShown: false }} />
      <Stack.Screen name="Savings" component={SavingsScreen} options={{ title: 'Savings Goals', headerShown: false }} />
      <Stack.Screen name="AccountInfo" component={AccountInfoScreen} options={{ title: 'Account Info', headerShown: false }} />
    </Stack.Navigator>
  );
}

function MoreMenuScreen({ navigation }: any) {
  const MENU_ITEMS = [
    { emoji: '👤', label: 'Account Info', screen: 'AccountInfo' },
    { emoji: '💰', label: 'Savings Goals', screen: 'Savings' },
    { emoji: '🏆', label: 'Achievements & Badges', screen: 'Achievements' },
    { emoji: '📈', label: 'Monthly Summary', screen: 'Summary' },
    { emoji: '🔔', label: 'Reminders', screen: 'Reminders' },
    { emoji: '🤖', label: 'AI Budget Coach', screen: 'AICoach', premium: true },
  ];

  return (
    <View style={styles.moreMenu}>
      <Text style={[Typography.h2, { color: Colors.text, padding: 20, paddingBottom: 12 }]}>More</Text>
      {MENU_ITEMS.map(item => (
        <TouchableOpacity
          key={item.screen}
          style={styles.menuItem}
          onPress={() => navigation.navigate(item.screen)}
        >
          <Text style={{ fontSize: 28 }}>{item.emoji}</Text>
          <Text style={[Typography.h5, { color: Colors.text, flex: 1, marginLeft: 16 }]}>{item.label}</Text>
          {item.premium && (
            <View style={styles.premiumBadge}>
              <Text style={{ fontSize: 9, color: Colors.gold, fontWeight: '700' }}>PREMIUM</Text>
            </View>
          )}
          <Text style={{ color: Colors.textMuted, fontSize: 18 }}>›</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export function AppNavigator() {
  const { onboardingComplete } = useUserStore();

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!onboardingComplete ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        ) : (
          <Stack.Screen name="Main" component={MainTabs} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.cardBorder,
    height: 80,
    paddingBottom: 10,
    paddingTop: 8,
  },
  tabIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontSize: 10,
  },
  moreMenu: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: 60,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardBorder,
  },
  premiumBadge: {
    backgroundColor: Colors.gold + '33',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.gold,
    marginRight: 8,
  },
});
