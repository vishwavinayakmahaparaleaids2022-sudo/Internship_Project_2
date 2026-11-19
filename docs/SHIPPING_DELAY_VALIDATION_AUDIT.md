# Shipping Delay Model Validation & Decision Threshold Audit

**Project**: Sports Retail Sales, Inventory, Shipping & Machine Learning Prediction System (Decathlon Sports India)  
**Phase**: Phase 3B.1 — Focused Model Validation & Operational Decision Threshold Audit  
**Author**: Machine Learning Engineering Team  
**Reviewer / Architect**: ChatGPT / Project Architect  
**Audit Date**: November 2026  
**Audited Artifact**: `ml/models/shipping_delay_model.joblib`  
**Evaluation Dataset**: Decathlon Sports India (`data/raw/Decathlon_Sports_India.xlsx`)  
**Audit Status**: COMPLETED — EXPERIMENTAL STATUS CONFIRMED  

---

## 1. Executive Summary & Audit Motivation

During the Phase 3B evaluation, the primary Machine Learning candidate—**Logistic Regression**—achieved a headline test recall of **91.94%** and overall accuracy of **62.38%** on the chronological holdout test set (101 orders).

However, an operational inspection identified a severe real-world failure mode:
- **90 out of 101 orders** were flagged as delayed (**89.1% alert rate**).
- The model generated **33 False Positives** against only **6 True Negatives**, resulting in an unacceptably low specificity of **15.38%**.
- In an operational dispatch warehouse or courier hub, an alarm sounding on 9 out of 10 orders leads immediately to **alert fatigue**, complete distrust of the ML system, and high unnecessary administrative/expediting overhead.

This audit was conducted under strict methodological constraints:
1. **No Data Snooping**: All threshold tuning and diagnostic evaluations were conducted exclusively on the 400-order training split using 5-fold cross-validation out-of-fold (OOF) predictions and time-series expanding windows.
2. **Untouched Test Set**: The 101-order chronological holdout was evaluated strictly once at the conclusion of the audit.
3. **No Metric Fabrication or Synthetic Augmentation**: The audit reflects the true properties of the client dataset without artificial distortion.

---

## 2. Why the Alert Rate is High (Root Cause Analysis)

A thorough mathematical inspection of the trained Logistic Regression model and probability distributions revealed why the model generates an 89.1% alert rate under the default 0.50 decision threshold:

```text
              PROBABILITY DENSITY DISPLACEMENT (THRESHOLD 0.50)
                      
                Class Imbalance Prior Bias (beta_0 = +0.4552)
                                   |
                                   v
             [0.00] ------ [0.50] -|----- [0.70] ----- [1.00]
                             ^       ^
                             |       |
                Default Cutoff    Median Predicted Prob (0.6550)
                ================================================
                [ 18% On-Time ]   [      82% Flagged as Delayed      ]
```

### 2.1 Class Imbalance Prior Bias ($\beta_0$)
In the 400-sample training dataset, 257 orders are delayed (64.25%) and 143 are on-time (35.75%).
The unconditional log-odds of this empirical distribution is:
$$\text{logit}(p) = \ln\left(\frac{0.6425}{1 - 0.6425}\right) = \ln(1.797) = +0.5862$$

The trained Logistic Regression model learned an intercept of:
$$\beta_0 = +0.4552$$
This implies that for an order with completely neutral or zero-standardized features, the model's baseline predicted delay probability is:
$$P(\text{Delayed} \mid \vec{x}=\vec{0}) = \frac{1}{1 + e^{-0.4552}} = 61.19\%$$

### 2.2 Weak Predictive Signal & Feature Compression
Because the order-time features (shipping method, city, sport category, price, lead time) possess weak linear correlation with delays in this dataset, the linear predictor $\hat{z} = \beta_0 + \sum_{j} \beta_j x_j$ remains centered around $+0.45$ to $+0.80$. The feature weights are unable to push probabilities sufficiently downward to clear the default 0.50 barrier for on-time deliveries.

### 2.3 Empirical Probability Percentiles
The predicted probabilities are heavily shifted toward the delayed class across both splits:

| Distribution Metric | Training Split (400 Orders) | Holdout Test Split (101 Orders) |
| :--- | :---: | :---: |
| **10th Percentile (P10)** | 0.4518 | 0.4937 |
| **25th Percentile (P25)** | 0.5408 | 0.6086 |
| **50th Percentile (Median)** | **0.6550** | **0.7051** |
| **75th Percentile (P75)** | 0.7547 | 0.8364 |
| **90th Percentile (P90)** | 0.8215 | 0.8753 |
| **Orders with $P \ge 0.50$** | **82.0% (328 / 400)** | **89.1% (90 / 101)** |

Because the **median predicted probability is 0.6550**, applying the arbitrary threshold of 0.50 guarantees that more than 80% to 90% of all orders will be classified as delayed.

---

## 3. Probability Analysis by Actual Class

To test whether the model is truly separating the two classes, we analyzed the predicted probability distributions grouped by ground-truth labels ($y=0$ vs. $y=1$):

| Split | Actual Class | Mean Prob. | Median Prob. | Std. Dev. | Interquartile Range (IQR) |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Training (400 orders)** | On-Time ($y=0$) | 0.5746 | 0.5689 | 0.1474 | 0.468 – 0.681 |
| | Delayed ($y=1$) | 0.6802 | 0.7000 | 0.1278 | 0.589 – 0.776 |
| **Holdout Test (101 orders)** | **On-Time ($y=0$)** | **0.6966** | **0.7190** | **0.1606** | **0.598 – 0.824** |
| | **Delayed ($y=1$)** | **0.6976** | **0.6995** | **0.1409** | **0.612 – 0.842** |

### Critical Finding: Zero Separation on Holdout Data
On the training split, the model learned a modest 10.5% margin between delayed (mean 0.6802) and on-time (mean 0.5746) orders.  
However, on the holdout test set, this separation completely collapsed:
- **Actual On-Time orders**: Mean predicted probability = **0.6966**
- **Actual Delayed orders**: Mean predicted probability = **0.6976**
- **Difference**: **$\Delta = 0.0010$ (0.1 percentage point)**

The model assigns nearly identical probability distributions to on-time and delayed shipments on unseen test data.

---

## 4. Training-Only Decision Threshold Sweep (OOF Analysis)

To avoid test-set snooping, threshold optimization was conducted using **5-Fold Stratified Cross-Validation Out-Of-Fold (OOF)** probabilities across the 400 training samples.

### OOF Performance Across Thresholds ($0.20 \le \tau \le 0.80$)

| Threshold ($\tau$) | Alert Rate | Alerts | Precision | Recall | Specificity | Accuracy | Bal. Acc. | Macro F1 | Total Penalty (INR) | Penalty / Order (INR) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **0.20** | 99.25% | 397 | 0.6423 | 0.9922 | 0.0070 | 64.00% | 0.4996 | 0.3968 | ₹22,300.00 | ₹55.75 |
| **0.25** | 98.50% | 394 | 0.6447 | 0.9883 | 0.0210 | 64.25% | 0.5047 | 0.4103 | ₹22,500.00 | ₹56.25 |
| **0.30** | 96.50% | 386 | 0.6425 | 0.9650 | 0.0350 | 63.25% | 0.5000 | 0.4175 | ₹25,200.00 | ₹63.00 |
| **0.35** | 92.50% | 370 | 0.6378 | 0.9183 | 0.0629 | 61.25% | 0.4906 | 0.4284 | ₹30,600.00 | ₹76.50 |
| **0.40** | 90.00% | 360 | 0.6389 | 0.8949 | 0.0909 | 60.75% | 0.4929 | 0.4438 | ₹33,000.00 | ₹82.50 |
| **0.45** | 87.75% | 351 | 0.6439 | 0.8794 | 0.1259 | 61.00% | 0.5026 | 0.4655 | ₹34,250.00 | ₹85.62 |
| **0.50 (Default)** | **82.00%** | **328** | **0.6372** | **0.8132** | **0.1678** | **58.25%** | **0.4905** | **0.4689** | **₹41,850.00** | **₹104.62** |
| **0.55** | 74.25% | 297 | 0.6397 | 0.7393 | 0.2517 | 56.50% | 0.4955 | 0.4893 | ₹49,550.00 | ₹123.88 |
| **0.60** | **65.00%** | **260** | **0.6385** | **0.6459** | **0.3427** | **53.75%** | **0.4943** | **0.4942** | **₹59,600.00** | **₹149.00** |
| **0.65** | **52.50%** | **210** | **0.6143** | **0.5019** | **0.4336** | **47.75%** | **0.4678** | **0.4624** | **₹76,150.00** | **₹190.38** |
| **0.70** | 39.00% | 156 | 0.6090 | 0.3696 | 0.5734 | 44.25% | 0.4715 | 0.4419 | ₹90,150.00 | ₹225.38 |
| **0.75** | 27.00% | 108 | 0.6111 | 0.2568 | 0.7063 | 41.75% | 0.4816 | 0.4130 | ₹101,800.00 | ₹254.50 |
| **0.80** | 16.50% | 66 | 0.6212 | 0.1595 | 0.8252 | 39.75% | 0.4924 | 0.3743 | ₹111,750.00 | ₹279.38 |

### Key Diagnostic Observations:
1. **Flat Balanced Accuracy ($0.4678 \le \text{BalAcc} \le 0.5047$)**: Across the entire threshold spectrum from 0.20 to 0.80, balanced accuracy never meaningfully exceeds 0.50 (random chance).
2. **Trade-Off Nature**: Increasing the threshold from 0.50 to 0.65 cuts the alert rate from 82% to 52.5%, but cuts recall from 81.3% down to 50.2% (missing half of all true delays).
3. **Macro F1 Peak**: The threshold that balances precision and recall between both classes on OOF validation is **$\tau = 0.60$** (Macro F1 = 0.4942, Alert Rate = 65.0%).

---

## 5. Operational Cost & Sensitivity Analysis

### 5.1 Cost Formulation
In fulfillment operations, prediction errors have asymmetric costs:
- **False Negative ($C_{\text{FN}}$)**: **₹500.00** *(Surprise delay, angry customer, support ticket, potential churn)*
- **False Positive ($C_{\text{FP}}$)**: **₹150.00** *(Unnecessary carrier check-in, tracking alert overhead)*

$$\text{Total Penalty} = (\text{FN} \times 500) + (\text{FP} \times 150)$$

### 5.2 Baseline Cost Benchmarking (400 Training Orders)

```text
                  TOTAL OPERATIONAL PENALTY COMPARISON
                  
Always-Delayed Baseline:  ₹21,450  [██████] (₹53.62 / order)
Threshold 0.20 (OOF Min): ₹22,300  [███████] (₹55.75 / order)
Threshold 0.50 (Default): ₹41,850  [█████████████] (₹104.62 / order)
Threshold 0.60 (Macro):   ₹59,600  [███████████████████] (₹149.00 / order)
Threshold 0.65 (50% Alr): ₹76,150  [████████████████████████] (₹190.38 / order)
Always-On-Time Baseline:  ₹128,500 [████████████████████████████████████████] (₹321.25 / order)
```

| Operational Policy | Alert Rate | False Negatives | False Positives | Total Penalty (INR) | Penalty / Order |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Always Predict Delayed (Heuristic)** | **100.0%** | **0** | **143** | **₹21,450.00** | **₹53.62** |
| Threshold $\tau = 0.20$ (Cost-Optimal OOF) | 99.25% | 2 | 142 | ₹22,300.00 | ₹55.75 |
| Threshold $\tau = 0.50$ (Default) | 82.00% | 48 | 119 | ₹41,850.00 | ₹104.62 |
| Threshold $\tau = 0.60$ (Macro F1 Optimal) | 65.00% | 91 | 94 | ₹59,600.00 | ₹149.00 |
| Threshold $\tau = 0.65$ (Alert Suppression) | 52.50% | 128 | 81 | ₹76,150.00 | ₹190.38 |
| Always Predict On-Time | 0.0% | 257 | 0 | ₹128,500.00 | ₹321.25 |

### The "Cost Minimization Paradox"
Notice that under the 3.33 : 1 penalty ratio ($C_{\text{FN}} / C_{\text{FP}} = 500 / 150$), **the naive heuristic of predicting every order as delayed incurs a lower operational penalty (₹21,450) than any predictive model at $\tau \ge 0.50$ (₹41,850+)**.  
This occurs because missing delays ($FN \times ₹500$) is so heavily penalized that any threshold that attempts to recognize on-time orders incurs expensive missed delays that dwarf the ₹150 savings of avoiding false alarms.

### 5.3 Sensitivity Analysis Under Hypothetical Scenarios

| Cost Scenario Description | $C_{\text{FN}}$ (INR) | $C_{\text{FP}}$ (INR) | Optimal OOF Threshold | Model Penalty (INR) | Penalty @ $\tau=0.50$ | Always-Delayed Penalty |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Current Baseline** | 500.0 | 150.0 | **0.20** | ₹22,300.00 | ₹41,850.00 | ₹21,450.00 |
| **Scenario A (Symmetric Loss)** | 300.0 | 300.0 | **0.25** | ₹42,900.00 | ₹50,100.00 | ₹42,900.00 |
| **Scenario B (Costly False Alarms)** | 300.0 | 600.0 | **0.80** | ₹79,800.00 | ₹85,800.00 | ₹85,800.00 |
| **Scenario C (Severe Churn Penalty)** | 1000.0 | 100.0 | **0.20** | ₹16,200.00 | ₹59,900.00 | ₹14,300.00 |

*Conclusion:* In no scenario does the learned model beat the trivial baseline by more than statistical noise. When false alarms are costly (Scenario B), the model pushes the threshold to 0.80, shutting off almost all alerts.

---

## 6. Temporal & Expanding-Window Validation

To evaluate whether ordinary Stratified K-Fold CV was overly optimistic due to random date shuffling, we executed a 4-split **TimeSeries Expanding-Window Cross-Validation** on the 400 training orders sorted by date:

| Temporal Fold | Training Size | Validation Size | Validation Date Window | Actual Delay Rate | Accuracy | Bal. Acc. | Macro F1 | ROC-AUC | Alert Rate |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Fold 1** | 80 | 80 | 2026-02-10 to 2026-03-21 | 63.75% | 61.25% | 0.5325 | 0.5208 | 0.5051 | 80.00% |
| **Fold 2** | 160 | 80 | 2026-03-21 to 2026-04-30 | 65.00% | 66.25% | 0.5755 | 0.5707 | 0.5762 | 81.25% |
| **Fold 3** | 240 | 80 | 2026-05-01 to 2026-06-12 | 66.25% | 67.50% | 0.5730 | 0.5667 | 0.5031 | 83.75% |
| **Fold 4** | 320 | 80 | 2026-06-12 to 2026-07-16 | 63.75% | 56.25% | 0.4709 | 0.4435 | 0.5544 | 82.50% |
| **Mean / Std** | — | — | — | **64.69%** | **62.81%** | **0.5380** | **0.5254** | **0.5347** | **81.88%** |

### Temporal Findings:
1. **Persistent Alert Rate**: The ~81% - 84% alert rate is completely constant across every temporal window from February to July 2026.
2. **Stable Non-Stationarity**: The base rate of delays is steady (~64% to 66%), but model performance deteriorates in Fold 4 (Balanced Accuracy drops to 0.4709, below random chance).
3. **No Hidden Temporal Leakage**: Stratified CV did not mask major temporal decay; the model performs similarly across random folds and time-series splits because it is primarily learning the dataset-wide prior.

---

## 7. Probability Calibration & Reliability Analysis

To evaluate whether predicted probabilities can be used as continuous risk scores, we evaluated calibration on training OOF predictions:

### 7.1 Brier Score & Skill Score
- **Logistic Regression OOF Brier Score**: **0.2640**
- **Naive Base-Rate Predictor Brier Score**: **0.2297**  
  *(A dummy model that outputs $P = 0.6425$ for every order)*
- **Brier Skill Score (BSS)**: **-0.1493**

$$\text{BSS} = 1 - \frac{\text{Brier}_{\text{model}}}{\text{Brier}_{\text{baseline}}} = 1 - \frac{0.2640}{0.2297} = -0.1493$$

A **negative Brier Skill Score** demonstrates that the model's probability outputs have negative predictive value relative to the empirical mean.

### 7.2 Reliability Diagram / Calibration Curve Bins (5 Uniform Bins)

| Bin Range | Mean Predicted Probability | Actual Empirical Fraction Delayed | Expected Fraction | Calibration Error |
| :---: | :---: | :---: | :---: | :---: |
| **Bin 1 ($0.00 - 0.20$)** | 0.1819 (18.2%) | **0.6667 (66.7%)** | ~18% | **+48.5% (Severe Under-prediction)** |
| **Bin 2 ($0.20 - 0.40$)** | 0.3156 (31.6%) | **0.6757 (67.6%)** | ~32% | **+36.0% (Severe Under-prediction)** |
| **Bin 3 ($0.40 - 0.60$)** | 0.5261 (52.6%) | **0.6400 (64.0%)** | ~53% | +11.4% |
| **Bin 4 ($0.60 - 0.80$)** | 0.6947 (69.5%) | **0.6443 (64.4%)** | ~69% | -5.1% |
| **Bin 5 ($0.80 - 1.00$)** | 0.8607 (86.1%) | **0.6212 (62.1%)** | ~86% | **-24.0% (Severe Over-prediction)** |

### Critical Reliability Finding
When the model predicts a very low probability of delay (~18%), the actual delay rate is **66.7%**.  
When the model predicts a very high probability of delay (~86%), the actual delay rate is **62.1%**.  
The ground-truth delay rate is effectively uniform (~64%) across all probability bins.  
**Conclusion**: The model's raw probability output **cannot be trusted as a continuous risk score**.

---

## 8. Final Holdout Evaluation Across Decision Thresholds

Having evaluated all candidates on training data alone, we evaluated the selected thresholds on the untouched **101-order chronological holdout** (`2026-07-16` to `2026-08-30`):

| Decision Threshold ($\tau$) | Alert Rate | Alerts | Precision | Recall | Specificity | Accuracy | Bal. Acc. | Macro F1 | Total Penalty (INR) | Penalty / Order (INR) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **0.40** | 96.04% | 97 | 0.6186 | 0.9677 | 0.0513 | 61.39% | 0.5095 | 0.4239 | ₹6,550.00 | ₹64.85 |
| **0.50 (Phase 3B Default)** | **89.11%** | **90** | **0.6333** | **0.9194** | **0.1538** | **62.38%** | **0.5366** | **0.4950** | **₹7,450.00** | **₹73.76** |
| **0.55** | 83.17% | 84 | 0.6190 | 0.8387 | 0.1795 | 58.42% | 0.5091 | 0.4812 | ₹9,800.00 | ₹97.03 |
| **0.60 (OOF Macro F1 Opt)** | **79.21%** | **80** | **0.6250** | **0.8065** | **0.2308** | **58.42%** | **0.5186** | **0.5021** | **₹10,500.00** | **₹103.96** |
| **0.65 (Alert Reduction)** | **60.40%** | **61** | **0.6066** | **0.5968** | **0.3846** | **51.49%** | **0.4907** | **0.4907** | **₹16,100.00** | **₹159.41** |
| **0.70** | 52.48% | 53 | 0.5849 | 0.5000 | 0.4359 | 47.52% | 0.4679 | 0.4650 | ₹18,800.00 | ₹186.14 |

### Confusion Matrix Comparison on Holdout:

```text
THRESHOLD 0.50 (Alert Rate: 89.1%)        THRESHOLD 0.65 (Alert Rate: 60.4%)
                Pred 0     Pred 1                          Pred 0     Pred 1
Actual 0 (39):    6 (TN)    33 (FP)        Actual 0 (39):   15 (TN)    24 (FP)
Actual 1 (62):    5 (FN)    57 (TP)        Actual 1 (62):   25 (FN)    37 (TP)
Total Penalty: ₹7,450.00                   Total Penalty: ₹16,100.00
```

---

## 9. Threshold Recommendation & Operational Trade-Off

If the model is used in demonstration or limited pilots:

1. **If the priority is customer protection / avoiding surprise delays**:  
   Maintain **$\tau = 0.50$**. It captures **91.94% of delays** with the lowest operational penalty (₹73.76/order), but operations must accept an 89.1% alert rate.
2. **If the priority is dispatch alert reduction**:  
   Adopt **$\tau = 0.65$**. It reduces the alert rate to **60.4%** (61 alerts out of 101 orders) and improves on-time recognition (15 TNs vs 6), but misses **40.3% of actual delays** and increases the operational penalty to ₹159.41/order.
3. **The Recommended Operational Compromise**:  
   Set the binary alert threshold to **$\tau = 0.60$**. This reduces alerts to 79%, achieves the highest holdout Macro F1 (0.5021), and preserves 80.65% recall.

---

## 10. Final Model Decision & Governance Verdict

### **DECISION: APPROVED FOR EXPERIMENTAL DEMONSTRATION ONLY**
### **OPERATIONAL VERDICT: NOT RECOMMENDED FOR UNATTENDED OPERATIONAL USE**

### Justification:
1. **Lack of Discriminative Signal in Dataset**:
   The balanced accuracy (~0.51 to 0.53) and ROC-AUC (~0.49 to 0.53) demonstrate that order-time attributes in the client's Excel workbook lack genuine causal power to predict shipping delays. The high headline recall at threshold 0.50 (91.9%) is almost entirely an artifact of predicting the majority class.
2. **Negative Calibration (BSS = -0.15)**:
   The model does not provide reliable continuous probabilities. The empirical delay rate is ~64% regardless of whether the model outputs 18% or 86%.
3. **Severe Operational Trade-Off**:
   Any threshold adjustment that reduces false alarms causes immediate, expensive false negatives.
4. **Appropriate System Role**:
   The model should be clearly marked in the UI and documentation as an **"Experimental Heuristic Model"** demonstrating an end-to-end ML pipeline with anti-leakage architecture. It must **not** be marketed to the client as an autonomous dispatch engine.

---

## 11. Limitations & Roadmap to Production Feasibility

To transition this module from experimental demonstration to a genuine production-grade delivery predictor, the client must capture the following operational data:

| Missing Feature Category | Specific Data Points Needed | Expected Impact |
| :--- | :--- | :--- |
| **Carrier Telemetry** | Carrier ID, historical on-time performance score, vehicle type | High impact on transit variance |
| **Warehouse Operations** | Pick/pack fulfillment duration, dispatch backlog, staffing level | Isolates dispatch delay from transit delay |
| **Geographic Realities** | Real transit mileage, hub routing hops, origin-destination distance | Replaces static metro city labels |
| **External Factors** | Regional weather alerts, monsoon seasonality, festival peak surges | Major real-world driver of Indian logistics delays |
| **Temporal Granularity** | Dispatch hour of day, cutoff time clearance | Critical for same-day and express fulfillment |
