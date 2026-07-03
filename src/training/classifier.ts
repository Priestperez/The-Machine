/**
 * Custom Vulnerability Classifier Training
 * Uses TensorFlow.js to train a simple text classifier on audit reports.
 * This module is a proof-of-concept and uses bag-of-words features.
 */

// @ts-ignore: optional dependency for local training environment
import * as tf from '@tensorflow/tfjs-node';
import * as fs from 'fs';
import { VulnerabilityType, AuditReport } from '../types';

interface TrainingSample {
  text: string;
  label: VulnerabilityType;
}

export class VulnerabilityClassifier {
  private model: tf.LayersModel | null = null;
  private vocabulary: Map<string, number> = new Map();

  /**
   * Load audit reports from JSON files and create training samples
   */
  loadTrainingData(reportPaths: string[]): TrainingSample[] {
    const samples: TrainingSample[] = [];
    reportPaths.forEach(path => {
      if (!fs.existsSync(path)) return;
      const data: AuditReport = JSON.parse(fs.readFileSync(path, 'utf-8'));
      data.findings.forEach(f => {
        samples.push({
          text: f.description,
          label: f.type
        });
      });
    });
    return samples;
  }

  /**
   * Tokenize text and build vocabulary
   */
  private buildVocabulary(samples: TrainingSample[]): void {
    samples.forEach(s => {
      const tokens = s.text.toLowerCase().split(/\W+/).filter(t => t.length > 2);
      tokens.forEach(tok => {
        if (!this.vocabulary.has(tok)) {
          this.vocabulary.set(tok, this.vocabulary.size + 1);
        }
      });
    });
  }

  /**
   * Convert a sample to one‑hot vector using vocabulary
   */
  private vectorize(text: string): number[] {
    const vec = new Array(this.vocabulary.size).fill(0);
    const tokens = text.toLowerCase().split(/\W+/).filter(t => t.length > 2);
    tokens.forEach(tok => {
      const idx = this.vocabulary.get(tok);
      if (idx !== undefined) vec[idx - 1] += 1;
    });
    return vec;
  }

  /**
   * Train the classifier with provided samples
   */
  async train(samples: TrainingSample[]): Promise<void> {
    if (samples.length === 0) return;
    this.buildVocabulary(samples);

    const xs = tf.tensor2d(
      samples.map(s => this.vectorize(s.text))
    );

    const labelIndex: Partial<Record<VulnerabilityType, number>> = {};
    let counter = 0;
    samples.forEach(s => {
      if (labelIndex[s.label] === undefined) {
        labelIndex[s.label] = counter++;
      }
    });

    const ys = tf.tensor2d(
      samples.map(s => {
        const arr = new Array(Object.keys(labelIndex).length).fill(0);
        const idx = labelIndex[s.label] as number | undefined;
        if (idx !== undefined && idx >= 0 && idx < arr.length) {
          arr[idx] = 1;
        }
        return arr;
      })
    );

    const model = tf.sequential();
    model.add(tf.layers.dense({inputShape: [this.vocabulary.size], units: 64, activation: 'relu'}));
    model.add(tf.layers.dropout({ rate: 0.2 }));
    model.add(tf.layers.dense({ units: Object.keys(labelIndex).length, activation: 'softmax' }));

    model.compile({
      optimizer: 'adam',
      loss: 'categoricalCrossentropy',
      metrics: ['accuracy']
    });

    await model.fit(xs, ys, {
      epochs: 20,
      batchSize: 8,
      shuffle: true
    });

    this.model = model;
    console.log('Training complete. Model ready.');
  }

  /**
   * Predict vulnerability type from text
   */
  predict(text: string): VulnerabilityType | null {
    if (!this.model) return null;
    const vec = tf.tensor2d([this.vectorize(text)]);
    const prediction = this.model.predict(vec) as tf.Tensor;
    const data = prediction.arraySync()[0] as number[];
    const idx = data.indexOf(Math.max(...data));
    // map index back to label (requires stored mapping)
    const labels = Object.keys((this.model as any).outputs ? {} : {});
    if (idx >= 0 && labels.length > idx) {
      // no-op type placeholder; mapping logic not yet implemented
      return null;
    }

    return null;
  }
}

// CLI usage
if (require.main === module) {
  (async () => {
    const classifier = new VulnerabilityClassifier();
    const reports = process.argv.slice(2);
    const samples = classifier.loadTrainingData(reports);
    await classifier.train(samples);
    // model can be saved if needed
    console.log(`Trained on ${samples.length} samples`);
  })();
}
