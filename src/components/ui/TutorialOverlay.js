import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
  PanResponder,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, Mask, Rect, Circle } from 'react-native-svg';
import { setTutorialCompleted } from '../../store/slices/authSlice';
import { useTutorial } from '../../context/TutorialContext';

const TutorialOverlay = () => {
  const [screenDimensions, setScreenDimensions] = useState(Dimensions.get('window'));
  const { width, height } = screenDimensions;
  const [currentStep, setCurrentStep] = useState(0);
  const [fadeAnim] = useState(new Animated.Value(0));
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { elementPositions } = useTutorial();
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        return Math.abs(gestureState.dx) > 20;
      },
      onPanResponderRelease: (evt, gestureState) => {
        if (gestureState.dx > 50) {
          // Swipe right - previous step
          if (currentStep > 0) {
            const prevStep = currentStep - 1;
            setCurrentStep(prevStep);
            navigateToStep(prevStep);
          }
        } else if (gestureState.dx < -50) {
          // Swipe left - next step
          if (currentStep < tutorialSteps.length - 1) {
            const nextStep = currentStep + 1;
            setCurrentStep(nextStep);
            navigateToStep(nextStep);
          } else {
            handleFinish();
          }
        }
      },
    })
  ).current;

  const navigateToStep = (step) => {
    const stepData = tutorialSteps[step];
    if (stepData.highlightKey === 'homeTab') {
      navigation.navigate('MainTabs', { screen: 'Home' });
    } else if (stepData.highlightKey === 'attractionsTab') {
      navigation.navigate('MainTabs', { screen: 'Attrazioni', params: { viewMode: 'list' } });
    } else if (stepData.highlightKey === 'bookingsTab') {
      navigation.navigate('MainTabs', { screen: 'Prenotazioni' });
    } else if (stepData.highlightKey === 'profileTab') {
      navigation.navigate('MainTabs', { screen: 'Profilo' });
    }
  };

  const tutorialSteps = useMemo(() => {
    const homeTabPos = elementPositions.homeTab;
    const attractionsTabPos = elementPositions.attractionsTab;
    const bookingsTabPos = elementPositions.bookingsTab;
    const profileTabPos = elementPositions.profileTab;
    const viewModePos = elementPositions.viewMode;
    const firstCardPos = elementPositions.firstCard;

    // Solo procedere se le posizioni base sono disponibili
    if (!homeTabPos || !attractionsTabPos || !bookingsTabPos || !profileTabPos) {
      return [];
    }

    const steps = [
      {
        title: t('tutorialWelcome'),
        description: t('discoverAttractions'),
        highlightKey: 'homeTab',
        pointerPosition: { top: homeTabPos.y + homeTabPos.height / 2, left: homeTabPos.x + homeTabPos.width / 2 },
      },
      {
        title: t('tutorialNavigation'),
        description: t('tutorialNavigationDesc'),
        highlightKey: 'homeTab',
        pointerPosition: { top: homeTabPos.y + homeTabPos.height / 2, left: homeTabPos.x + homeTabPos.width / 2 },
      },
      {
        title: t('tutorialBooking'),
        description: t('tutorialBookingDesc'),
        highlightKey: 'attractionsTab',
        pointerPosition: { top: attractionsTabPos.y + attractionsTabPos.height / 2, left: attractionsTabPos.x + attractionsTabPos.width / 2 },
        navigateTo: 'MainTabs',
        navigateParams: { screen: 'Attrazioni', params: { viewMode: 'list' } },
      },
    ];

    // Aggiungi step per toggleView solo se disponibile
    if (viewModePos) {
      steps.push({
        title: t('tutorialViewMode'),
        description: t('tutorialViewModeDesc'),
        highlightKey: 'viewMode',
        pointerPosition: { top: viewModePos.y + viewModePos.height / 2, left: viewModePos.x + viewModePos.width / 2 },
      });
    }

    // Aggiungi step per firstCard solo se disponibile
    if (firstCardPos) {
      steps.push({
        title: t('tutorialFirstCard'),
        description: t('tutorialFirstCardDesc'),
        highlightKey: 'firstCard',
        pointerPosition: { top: firstCardPos.y, left: firstCardPos.x, width: firstCardPos.width, height: firstCardPos.height },

      });
    }

    // Aggiungi gli step finali
    steps.push(
      {
        title: t('tutorialTickets'),
        description: t('tutorialTicketsDesc'),
        highlightKey: 'bookingsTab',
        pointerPosition: { top: bookingsTabPos.y + bookingsTabPos.height / 2, left: bookingsTabPos.x + bookingsTabPos.width / 2 },
      },
      {
        title: t('tutorialProfile'),
        description: t('tutorialProfileDesc'),
        highlightKey: 'profileTab',
        pointerPosition: { top: profileTabPos.y + profileTabPos.height / 2, left: profileTabPos.x + profileTabPos.width / 2 },
      }
    );

    // Log delle posizioni calcolate per debug
    steps.forEach(step => {
      console.log(`Pointer position for ${step.highlightKey}:`, step.pointerPosition);
    });

    return steps;
  }, [t, elementPositions]);

  const currentStepData = tutorialSteps[currentStep];
  const isHighlighted = currentStepData ? true : false; // Show pointer only if step data is available

  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setScreenDimensions(window);
    });

    return () => subscription?.remove();
  }, []);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [currentStep]);

  useEffect(() => {
    // Force re-render when element positions change
    console.log('Element positions updated:', elementPositions);
  }, [elementPositions]);

  useEffect(() => {
    // Navigate to Home when tutorial starts
    setTimeout(() => {
      navigation.navigate('MainTabs', { screen: 'Home' });
    }, 100);
  }, []);

  const handleNext = () => {
    if (currentStep < tutorialSteps.length - 1) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      // Navigate to the tab for the next step
      const stepData = tutorialSteps[nextStep];
      if (stepData.navigateTo && stepData.navigateParams) {
        navigation.navigate(stepData.navigateTo, stepData.navigateParams);
      } else if (stepData.highlightKey === 'viewMode') {
        // Stay on the same screen for viewMode step
      } else if (stepData.highlightKey === 'firstCard') {
        // Stay on the same screen for firstCard step
      } else if (stepData.highlightKey === 'bookingsTab') {
        navigation.navigate('MainTabs', { screen: 'Prenotazioni' });
      } else if (stepData.highlightKey === 'profileTab') {
        navigation.navigate('MainTabs', { screen: 'Profilo' });
      }
    } else {
      handleFinish();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      const prevStep = currentStep - 1;
      setCurrentStep(prevStep);
      navigateToStep(prevStep);
    }
  };

  const handleSkip = () => {
    handleFinish();
  };

  const handleFinish = () => {
    dispatch(setTutorialCompleted(true));
    navigation.navigate('MainTabs', { screen: 'Home' });
  };



  if (!currentStepData || !elementPositions[currentStepData.highlightKey]) {
    return null; // Non renderizzare se non ci sono dati per il passo corrente o posizione non disponibile
  }

  return (
    <Animated.View style={[styles.overlay, { opacity: fadeAnim }]} {...panResponder.panHandlers}>
      <Svg height="100%" width="100%" style={StyleSheet.absoluteFillObject}>
        <Defs>
          <Mask id="mask">
            <Rect width="100%" height="100%" fill="white" />
            {Array.isArray(currentStepData.pointerPosition) ? (
              currentStepData.pointerPosition.map((pos, index) => (
                index === 0 ? (
                  <Circle
                    key={index}
                    cx={pos.left}
                    cy={pos.top}
                    r="30"
                    fill="black"
                  />
                ) : (
                  <Rect
                    key={index}
                    x={pos.left}
                    y={pos.top}
                    width={firstCardPos.width}
                    height={firstCardPos.height}
                    fill="black"
                    rx="12"
                  />
                )
              ))
            ) : (
              currentStepData.highlightKey === 'firstCard' ? (
                <Rect
                  x={currentStepData.pointerPosition.left}
                  y={currentStepData.pointerPosition.top}
                  width={currentStepData.pointerPosition.width}
                  height={currentStepData.pointerPosition.height - currentStepData.pointerPosition.height / 13}
                  fill="black"
                  rx="12"
                />
              ) : (
                <Circle
                  cx={currentStepData.pointerPosition.left}
                  cy={currentStepData.pointerPosition.top}
                  r="30"
                  fill="black"
                />
              )
            )}
          </Mask>
        </Defs>
        <Rect width="100%" height="100%" fill="rgba(0, 0, 0, 0.81)" mask="url(#mask)" />
      </Svg>

      <View style={styles.content}>
        <View style={styles.textContainer}>
          <Text style={styles.title}>{currentStepData.title}</Text>
          <Text style={styles.description}>{currentStepData.description}</Text>
        </View>

        <View style={styles.buttonContainer}>
          <View style={styles.topButtonsContainer}>
            <TouchableOpacity
              style={[styles.backButton, currentStep === 0 && styles.disabledButton]}
              onPress={handleBack}
              disabled={currentStep === 0}
            >
              <Ionicons name="arrow-back" size={30} color={currentStep === 0 ? '#666' : '#fff'} />
              {/* <Text style={[styles.backText, currentStep === 0 && styles.disabledText]}>
                {t('tutorialBack')}
              </Text> */}
            </TouchableOpacity>

            <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
              {/* <Text style={styles.nextText}>
                {currentStep === tutorialSteps.length - 1 ? t('tutorialFinish') : t('tutorialNext')}
              </Text> */}
              <Ionicons
                name={currentStep === tutorialSteps.length - 1 ? 'checkmark' : 'arrow-forward'}
                size={30}
                color="#fff"
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
            <Text style={styles.skipText}>{t('tutorialSkip')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
  },
  background: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
  },
  // textContainer: {
  //   backgroundColor: '#fff',
  //   borderRadius: 12,
  //   padding: 20,
  //   marginBottom: 20,
  //   width: '90%',
  //   alignItems: 'center',
  // },
  title: {
    fontSize: 24,
    fontFamily: 'QualyBold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 10,
  },
  description: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    lineHeight: 24,
  },
  pointer: {
    position: 'absolute',
    zIndex: 1001,
  },
  buttonContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    position: 'absolute',
    bottom: 140,
    width: '90%',
  },
  topButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 20,
  },
  backButton: {
    backgroundColor: '#557129',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
  },
  // backText: {
  //   fontSize: 16,
  //   color: '#fff',
  //   fontWeight: '600',
  //   marginLeft: 8,
  // },
  disabledButton: {
    opacity: 0.5,
  },
  disabledText: {
    color: '#666',
  },
  skipButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  skipText: {
    fontSize: 13,
    color: '#fff',
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  nextButton: {
    backgroundColor: '#557129',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 70,
  },
  // nextText: {
  //   fontSize: 16,
  //   color: '#fff',
  //   fontWeight: '600',
  //   marginRight: 8,
  // },
});

export default TutorialOverlay;
