// mobile/app/nasa.jsx (renamed or pasted into your FAQ file)
import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  LayoutAnimation, 
  Platform, 
  UIManager,
  ScrollView // Added ScrollView
} from 'react-native';
import { useTheme } from './ThemeContext';
import { useLanguage } from './LanguageContext';
import { MaterialIcons } from '@expo/vector-icons';
import SafeAreaWrapper from './components/safeAreaWrapper'; // Import Added
import CustomHeader from './components/customHeader';       // Import Added

// Activar animaciones en Android para LayoutAnimation
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// --- Componente Individual de Acordeón ---
const AccordionItem = ({ question, answer }) => {
  const [expanded, setExpanded] = useState(false);
  const { theme } = useTheme();

  // Función para manejar el despliegue/cierre
  const toggleExpand = () => {
    // Aplica la animación nativa de layout
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(!expanded);
  };

  return (
    <View style={[
      styles.accordionContainer, 
      { borderColor: theme.border || '#E0E0E0' } // Use theme border if available
    ]}>
      {/* 1. Botón de Pregunta */}
      <TouchableOpacity
        style={[styles.questionButton, { backgroundColor: theme.card || theme.surface }]} // Changed to theme.card for consistency
        onPress={toggleExpand}
        activeOpacity={0.7}
      >
        <Text style={[styles.questionText, { color: theme.text }]}>{question}</Text>
        {/* Ícono de flecha que rota */}
        <MaterialIcons 
          name={expanded ? 'keyboard-arrow-up' : 'keyboard-arrow-down'} 
          size={24} 
          color={theme.text} 
        />
      </TouchableOpacity>

      {/* 2. Respuesta que se muestra condicionalmente */}
      {expanded && (
        <View style={[styles.answerView, { backgroundColor: theme.background || '#f9f9f9', borderColor: theme.border || '#E0E0E0' }]}>
          <Text style={[styles.answerText, { color: theme.textLight || theme.text }]}>{answer}</Text>
        </View>
      )}
    </View>
  );
};

// --- Componente Principal de la Pantalla ---
export default function AlertsScreen() {
  const { theme } = useTheme();
  const { t } = useLanguage();

  // Datos de las Preguntas Frecuentes (FAQ)
  const faqData = [
    { id: 1, question: t('faq.q1'), answer: t('faq.a1') },
    { id: 2, question: t('faq.q2'), answer: t('faq.a2') },
    { id: 3, question: t('faq.q3'), answer: t('faq.a3') },
    { id: 4, question: t('faq.q4'), answer: t('faq.a4') },
    { id: 5, question: t('faq.q5'), answer: t('faq.a5') },
    { id: 6, question: t('faq.q6'), answer: t('faq.a6') },
    { id: 7, question: t('faq.q7'), answer: t('faq.a7') },
    { id: 8, question: t('faq.q8'), answer: t('faq.a8') },
  ];

  return (
    <SafeAreaWrapper style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Added Custom Header */}
      <CustomHeader title={t('faq.title')} backTo="/(tabs)/user" />
      
      {/* Wrapped in ScrollView so you can see all items */}
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Mapeo de los datos para crear los componentes de acordeón */}
        {faqData.map(item => (
          <AccordionItem 
            key={item.id} 
            question={item.question} 
            answer={item.answer} 
          />
        ))}
      </ScrollView>
    </SafeAreaWrapper>
  );
}

// --- Estilos ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    // Removed paddingTop: 50 because CustomHeader and SafeAreaWrapper handle this now
  },
  scrollContent: {
    padding: 20, // Padding moved here for the scroll view
    paddingBottom: 40,
  },
  // Removed 'title' style because CustomHeader handles the title now
  
  // --- Estilos del Acordeón ---
  accordionContainer: {
    width: '100%',
    marginBottom: 12,
    borderRadius: 12, // Increased radius for modern look
    overflow: 'hidden',
    borderWidth: 1,
  },
  questionButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  questionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
  answerView: {
    padding: 16,
    borderTopWidth: 1,
  },
  answerText: {
    fontSize: 15,
    lineHeight: 22,
  },
});