import { describe, expect, it } from 'vitest';
import { useAppStore } from './useAppStore';

describe('patient sex model switching', () => {
  it('switches selectedModelId when profile.sex changes between male, female, and child', () => {
    const store = useAppStore.getState();

    store.setProfileSex('female');
    expect(useAppStore.getState().profile.sex).toBe('female');
    expect(useAppStore.getState().selectedModelId).toBe('female-adult');

    store.setProfileSex('child');
    expect(useAppStore.getState().profile.sex).toBe('child');
    expect(useAppStore.getState().selectedModelId).toBe('pediatric-child');

    store.setProfileSex('male');
    expect(useAppStore.getState().profile.sex).toBe('male');
    expect(useAppStore.getState().selectedModelId).toBe('male-adult');
  });

  it('synchronizes age, heightCm, and weightKg globally across page navigation', () => {
    const store = useAppStore.getState();
    store.updateProfile({ age: 64, heightCm: 165, weightKg: 68 });
    store.setActiveTab('treat');
    expect(useAppStore.getState().profile.age).toBe(64);
    expect(useAppStore.getState().profile.heightCm).toBe(165);
    expect(useAppStore.getState().profile.weightKg).toBe(68);
    store.setActiveTab('insights');
    expect(useAppStore.getState().profile.age).toBe(64);
    expect(useAppStore.getState().profile.heightCm).toBe(165);
    expect(useAppStore.getState().profile.weightKg).toBe(68);
  });

  it('clears activeAssessmentId override when setProfileSex is called and restores selectedModelId on clearActiveAssessment', () => {
    const store = useAppStore.getState();
    store.setProfileSex('female');
    useAppStore.setState({
      activeAssessmentId: 'assess-male-1',
      selectedModelId: 'male-adult',
    });

    store.setProfileSex('female');
    expect(useAppStore.getState().activeAssessmentId).toBeNull();
    expect(useAppStore.getState().selectedModelId).toBe('female-adult');

    useAppStore.setState({
      activeAssessmentId: 'assess-male-2',
      selectedModelId: 'male-adult',
    });
    store.clearActiveAssessment();
    expect(useAppStore.getState().activeAssessmentId).toBeNull();
    expect(useAppStore.getState().selectedModelId).toBe('female-adult');
  });

  it('defaults to Patient Data (nurse) and redirects home tab to nurse', () => {
    const store = useAppStore.getState();
    store.setActiveTab('home');
    expect(useAppStore.getState().activeTab).toBe('nurse');
  });
});
