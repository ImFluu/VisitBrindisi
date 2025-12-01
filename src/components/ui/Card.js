import React, { forwardRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const Card = forwardRef(({
  title,
  subtitle,
  description,
  price,
  image,
  onPress,
  actionText = 'VEDI DETTAGLI',
  secondaryActionText,
  secondaryActionIcon,
  secondaryActionOnPress,
  variant = 'default',
}, ref) => {
  return (
    <View ref={ref} style={styles.container}>
      <TouchableOpacity
        style={[styles.card, styles[variant]]}
        onPress={onPress}
        activeOpacity={0.7}
      >
        {image && (
          <Image source={image} style={styles.image} />
        )}

        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.textContainer}>
              <Text style={styles.title} numberOfLines={1}>
                {title}
              </Text>
              {subtitle && (
                <Text style={styles.subtitle} numberOfLines={1}>
                  {subtitle}
                </Text>
              )}
            </View>

            {price && (
              <View style={styles.priceContainer}>
                <Text style={styles.price}>{price}€</Text>
              </View>
            )}
          </View>

          {description && (
            <Text style={styles.description} numberOfLines={2}>
              {description}
            </Text>
          )}

          {(actionText || secondaryActionText) && (
            <View style={styles.footer}>
              {actionText && (
                <Text style={styles.actionText}>{actionText}</Text>
              )}
              {secondaryActionText && (
                <TouchableOpacity
                  style={styles.secondaryAction}
                  onPress={secondaryActionOnPress}
                >
                  <Text style={styles.secondaryActionText}>{secondaryActionText}</Text>
                  {secondaryActionIcon && (
                    <Ionicons name={secondaryActionIcon} size={16} color="#fff" />
                  )}
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </TouchableOpacity>

    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  card: {
    backgroundColor: '#425622',
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  default: {
    padding: 15,
  },
  withImage: {
    padding: 0,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 150,
    resizeMode: 'cover',
  },
  content: {
    padding: 15,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  textContainer: {
    flex: 1,
    marginRight: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#F3F1E9',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#F3F1E9',
  },
  priceContainer: {
    backgroundColor: '#557129',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  price: {
    color: '#F3F1E9',
    fontWeight: 'bold',
    fontSize: 14,
  },
  description: {
    fontSize: 14,
    color: '#d4d3d3ff',
    lineHeight: 20,
    marginBottom: 12,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionText: {
    color: '#f0f0f0',
    fontWeight: '600',
    fontSize: 14,
  },
  secondaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#557129',
  },
  secondaryActionText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
    marginRight: 4,
  },

});

export default Card;
