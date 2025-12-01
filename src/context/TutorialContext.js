import React, { useState, useRef, useEffect } from 'react';
import { Dimensions } from 'react-native';

let TutorialContext = null;

export const TutorialProvider = ({ children }) => {
  if (!TutorialContext) {
    TutorialContext = React.createContext();
  }

  const [elementPositions, setElementPositions] = useState({});
  const [screenDimensions, setScreenDimensions] = useState(Dimensions.get('window'));
  const elementRefs = useRef({});
  const measureTimeouts = useRef({});

  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setScreenDimensions(window);
      // Ricalcola posizioni quando dimensioni cambiano
      Object.keys(elementRefs.current).forEach(key => {
        measureElement(key);
      });
    });

    return () => subscription?.remove();
  }, []);

  const measureElement = (key) => {
    const ref = elementRefs.current[key];
    if (ref && ref.current && typeof ref.current.measure === 'function') {
      // Clear any existing timeout for this key
      if (measureTimeouts.current[key]) {
        clearTimeout(measureTimeouts.current[key]);
      }

      // Delay measurement to ensure layout is complete
      measureTimeouts.current[key] = setTimeout(() => {
        if (ref.current && typeof ref.current.measure === 'function') {
          ref.current.measure((x, y, width, height, pageX, pageY) => {
            // console.log(`Measuring ${key}:`, { x: pageX, y: pageY, width, height });
            setElementPositions(prev => ({
              ...prev,
              [key]: { x: pageX, y: pageY, width, height }
            }));
          });
        }
      }, 300); // Increased delay for better layout completion
    }
  };

  const registerElement = (key, ref) => {
    elementRefs.current[key] = ref;
    measureElement(key);
  };

  const unregisterElement = (key) => {
    setElementPositions(prev => {
      const newPositions = { ...prev };
      delete newPositions[key];
      return newPositions;
    });

    delete elementRefs.current[key];

    if (measureTimeouts.current[key]) {
      clearTimeout(measureTimeouts.current[key]);
      delete measureTimeouts.current[key];
    }
  };

  return (
    <TutorialContext.Provider value={{ elementPositions, registerElement, unregisterElement }}>
      {children}
    </TutorialContext.Provider>
  );
};

export const useTutorial = () => {
  if (!TutorialContext) {
    throw new Error('useTutorial must be used within a TutorialProvider');
  }
  return React.useContext(TutorialContext);
};
