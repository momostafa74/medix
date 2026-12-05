import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthProvider';
import { Loader } from '../components/ui';
import { colors } from '../theme';
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import HomeScreen from '../screens/HomeScreen';
import SectionScreen from '../screens/SectionScreen';
import AccountScreen from '../screens/AccountScreen';
import DoctorsScreen from '../screens/patient/DoctorsScreen';
import SpecialtiesScreen from '../screens/patient/SpecialtiesScreen';
import DoctorProfileScreen from '../screens/patient/DoctorProfileScreen';
import AppointmentsScreen from '../screens/patient/AppointmentsScreen';
import FavoritesScreen from '../screens/patient/FavoritesScreen';
import PatientProfileScreen from '../screens/patient/PatientProfileScreen';
import NotificationsScreen from '../screens/shared/NotificationsScreen';
import type { AppStackParams, AuthStackParams } from './types';

const AuthStack = createNativeStackNavigator<AuthStackParams>();
const AppStack = createNativeStackNavigator<AppStackParams>();

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: colors.petrol, background: colors.paper, card: colors.white, text: colors.ink, border: colors.line },
};

const screenOptions = {
  headerTintColor: colors.petrol,
  headerTitleStyle: { fontWeight: '700' as const, color: colors.ink },
  headerShadowVisible: false,
};

function AccountButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button">
      <Text style={styles.headerLink}>حسابي</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({ headerLink: { color: colors.petrol, fontWeight: '600', fontSize: 15 } });

export default function RootNavigator() {
  const { user, ready } = useAuth();
  if (!ready) return <Loader />;

  return (
    <NavigationContainer theme={navTheme}>
      {user ? (
        <AppStack.Navigator screenOptions={screenOptions}>
          <AppStack.Screen
            name="Home"
            component={HomeScreen}
            options={({ navigation }) => ({
              title: 'ميديكس',
              headerRight: () => <AccountButton onPress={() => navigation.navigate('Account')} />,
            })}
          />
          <AppStack.Screen name="Section" component={SectionScreen} options={({ route }) => ({ title: route.params.label })} />
          <AppStack.Screen name="Account" component={AccountScreen} options={{ title: 'حسابي' }} />
          <AppStack.Screen name="Doctors" component={DoctorsScreen} options={({ route }) => ({ title: route.params?.specialtyName || 'ابحث عن طبيب' })} />
          <AppStack.Screen name="Specialties" component={SpecialtiesScreen} options={{ title: 'التخصصات الطبية' }} />
          <AppStack.Screen name="DoctorProfile" component={DoctorProfileScreen} options={({ route }) => ({ title: route.params.name || 'الطبيب' })} />
          <AppStack.Screen name="Appointments" component={AppointmentsScreen} options={{ title: 'مواعيدي' }} />
          <AppStack.Screen name="Favorites" component={FavoritesScreen} options={{ title: 'المفضلة' }} />
          <AppStack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'الإشعارات' }} />
          <AppStack.Screen name="PatientProfile" component={PatientProfileScreen} options={{ title: 'بياناتي الشخصية' }} />
        </AppStack.Navigator>
      ) : (
        <AuthStack.Navigator screenOptions={screenOptions}>
          <AuthStack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          <AuthStack.Screen name="Register" component={RegisterScreen} options={{ title: 'إنشاء حساب' }} />
          <AuthStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ title: 'نسيت كلمة المرور' }} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
}
