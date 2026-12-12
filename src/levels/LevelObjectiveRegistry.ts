export type FoothillObjectiveId =
  | 'approach-charcoal-storage'
  | 'collect-charcoal'
  | 'approach-cinder-hearth'
  | 'load-charcoal'
  | 'ignite-furnace'
  | 'reach-target-temperature'
  | 'maintain-target-temperature'
  | 'approach-bellows-assembly'
  | 'operate-bellows'
  | 'reach-optimal-airflow'
  | 'adjust-draft-vent'
  | 'maintain-optimal-airflow'
  | 'maintain-optimal-hearth-equilibrium'
  | 'approach-gear-mechanism'
  | 'inspect-mechanical-transmission'
  | 'install-valid-gear-configuration'
  | 'establish-transmission-path'
  | 'achieve-output-speed-torque'
  | 'engage-automatic-bellows'
  | 'maintain-automated-airflow'
  | 'maintain-automated-hearth-equilibrium'
  | 'approach-barometric-tubes'
  | 'inspect-barometric-tubes'
  | 'adjust-barometric-valves'
  | 'boil-all-barometric-tubes'
  | 'maintain-stable-boiling'
  | 'record-tube-measurements'
  | 'approach-hypsometer-instrument'
  | 'inspect-hypsometer-instrument'
  | 'calibrate-zero-reference'
  | 'calibrate-upper-reference'
  | 'verify-calibration-standards'
  | 'measure-barometric-tube-a'
  | 'measure-barometric-tube-b'
  | 'measure-barometric-tube-c'
  | 'complete-hypsometer-analysis'
  | 'approach-elevation-workbench'
  | 'inspect-elevation-station'
  | 'import-hypsometer-measurements'
  | 'calculate-mean-boiling-temp'
  | 'convert-temp-to-pressure'
  | 'convert-pressure-to-elevation'
  | 'review-elevation-uncertainty'
  | 'submit-elevation-results'
  | 'review-observation-journal'
  | 'verify-trial-readiness'
  | 'review-resource-efficiency'
  | 'submit-forge-masters-trial'
  | 'receive-performance-evaluation'
  | 'complete-foothill-forge';

export type HighRidgeObjectiveId =
  | 'l2-explore-frozen-forge'
  | 'l2-inspect-weather-station'
  | 'l2-collect-charcoal'
  | 'l2-load-cinder-hearth'
  | 'l2-ignite-cinder-hearth'
  | 'l2-inspect-wind-protection'
  | 'l2-adjust-wind-shield'
  | 'l2-operate-bellows'
  | 'l2-reach-stable-operating-temp'
  | 'l2-maintain-stability-20s'
  | 'l2-complete-frozen-hearth'
  | 'l2-approach-advanced-gears'
  | 'l2-inspect-frozen-transmission'
  | 'l2-assemble-compound-gears'
  | 'l2-establish-cw-compound-path'
  | 'l2-achieve-frozen-speed-torque'
  | 'l2-operate-frozen-transmission-15s'
  | 'l2-inspect-equipment-condition'
  | 'l2-apply-gear-lubrication'
  | 'l2-engage-auto-bellows-level2'
  | 'l2-balance-wind-shield-and-bellows'
  | 'l2-maintain-optimal-airflow-wind'
  | 'l2-stabilize-hearth-temp-wind'
  | 'l2-keep-stress-below-critical'
  | 'l2-complete-mountain-wind-30s'
  | 'l2-complete-against-mountain-wind'
  | 'l2-approach-barometric-tubes'
  | 'l2-inspect-barometric-tubes'
  | 'l2-prepare-barometric-water'
  | 'l2-adjust-heat-valves'
  | 'l2-boil-all-mountain-tubes'
  | 'l2-maintain-mountain-boiling-20s'
  | 'l2-record-mountain-boiling-obs'
  | 'l2-approach-hypsometer'
  | 'l2-inspect-cold-hypsometer'
  | 'l2-stabilize-cold-hypsometer'
  | 'l2-calibrate-lower-reference'
  | 'l2-calibrate-upper-reference'
  | 'l2-verify-cold-calibration'
  | 'l2-measure-mountain-tube-a'
  | 'l2-measure-mountain-tube-b'
  | 'l2-measure-mountain-tube-c'
  | 'l2-validate-cold-dataset'
  | 'l2-inspect-elevation-station'
  | 'l2-import-mountain-dataset'
  | 'l2-calculate-mountain-pressure'
  | 'l2-calculate-mountain-elevation'
  | 'l2-submit-mountain-results'
  | 'l2-review-comparative-analysis'
  | 'l2-complete-height-of-mountain'
  | 'l2-approach-workbench-summit'
  | 'l2-review-summit-trial-reqs'
  | 'l2-verify-mechanical-mastery'
  | 'l2-verify-environmental-mastery'
  | 'l2-verify-scientific-precision'
  | 'l2-verify-mountain-elevation'
  | 'l2-review-l2-resource-efficiency'
  | 'l2-prepare-final-scientific-report'
  | 'l2-submit-summit-masters-trial'
  | 'l2-complete-ember-hypsometer';

export type TutorialObjectiveId = FoothillObjectiveId | HighRidgeObjectiveId;

export interface TutorialObjectiveSpec {
  readonly id: TutorialObjectiveId;
  readonly order: number;
  readonly title: string;
  readonly hint: string;
  readonly stationHint?: string;
}

export const FOOTHILL_TUTORIAL_OBJECTIVES: readonly TutorialObjectiveSpec[] = [
  {
    id: 'approach-charcoal-storage',
    order: 1,
    title: 'Approach the Charcoal Storage',
    hint: 'Walk to the oak Charcoal Storage bunker beside the hearth.',
  },
  {
    id: 'collect-charcoal',
    order: 2,
    title: 'Collect charcoal',
    hint: 'Press E at Charcoal Storage to gather charcoal charges.',
  },
  {
    id: 'approach-cinder-hearth',
    order: 3,
    title: 'Approach the Cinder Hearth',
    hint: 'Step up to the stone Cinder Hearth furnace on the left.',
  },
  {
    id: 'load-charcoal',
    order: 4,
    title: 'Load charcoal into the furnace',
    hint: 'Press E to open Furnace Controls and click Load Charcoal.',
  },
  {
    id: 'ignite-furnace',
    order: 5,
    title: 'Ignite the furnace',
    hint: 'Click Ignite Furnace to start hearth combustion.',
  },
  {
    id: 'reach-target-temperature',
    order: 6,
    title: 'Reach 850°C furnace temperature',
    hint: 'Feed sufficient charcoal until hearth heat reaches 850°C.',
  },
  {
    id: 'maintain-target-temperature',
    order: 7,
    title: 'Maintain 850°C for 10 seconds',
    hint: 'Keep hearth temperature at or above 850°C for 10.0 seconds.',
  },
  {
    id: 'approach-bellows-assembly',
    order: 8,
    title: 'Approach the Bellows Assembly',
    hint: 'Jump onto the Charcoal Storage bunker beneath the overhead bellows.',
  },
  {
    id: 'operate-bellows',
    order: 9,
    title: 'Operate the bellows',
    hint: 'Press E to open Bellows Controls, then Space (or Pump) to pump air.',
  },
  {
    id: 'reach-optimal-airflow',
    order: 10,
    title: 'Increase effective airflow to Optimal (60–80%)',
    hint: 'Pump steadily until effective furnace airflow reaches 60–80%.',
  },
  {
    id: 'adjust-draft-vent',
    order: 11,
    title: 'Adjust the furnace draft vent',
    hint: 'Use the Draft Vent control in Bellows Controls to regulate airflow.',
  },
  {
    id: 'maintain-optimal-airflow',
    order: 12,
    title: 'Maintain 60–80% airflow for 10 seconds',
    hint: 'Pump periodically to hold effective airflow between 60% and 80%.',
  },
  {
    id: 'maintain-optimal-hearth-equilibrium',
    order: 13,
    title: 'Hold 850–950°C with Optimal airflow for 15 seconds',
    hint: 'Keep hearth between 850–950°C while maintaining 60–80% effective airflow.',
  },
  {
    id: 'approach-gear-mechanism',
    order: 14,
    title: 'Approach the Coupled Gear Mechanism',
    hint: 'Walk to the brass Coupled Gear Mechanism on the right forge wall.',
  },
  {
    id: 'inspect-mechanical-transmission',
    order: 15,
    title: 'Inspect the Broken Transmission',
    hint: 'Press E near the Coupled Gear Mechanism to open the Gear Control Panel.',
  },
  {
    id: 'install-valid-gear-configuration',
    order: 16,
    title: 'Install a compatible gear configuration',
    hint: 'Mount a meshing intermediate gear onto the empty countershaft without overlaps or jams.',
  },
  {
    id: 'establish-transmission-path',
    order: 17,
    title: 'Establish a connected CW transmission path',
    hint: 'Bridge Input Shaft (12T) to Output Shaft (36T) with an even number of meshes for CW rotation.',
  },
  {
    id: 'achieve-output-speed-torque',
    order: 18,
    title: 'Achieve valid output speed and torque',
    hint: 'Configure 15–30 RPM CW output and at least 20 simulated torque units (24T idler achieves 20 RPM, 29.2 torque).',
  },
  {
    id: 'engage-automatic-bellows',
    order: 19,
    title: 'Engage automatic bellows operation',
    hint: 'Click Start Drive and Engage Transmission in the Gear Control Panel.',
  },
  {
    id: 'maintain-automated-airflow',
    order: 20,
    title: 'Maintain 60–80% airflow automatically for 15 seconds',
    hint: 'Let gear-driven bellows sustain 60–80% effective airflow continuously for 15.0s.',
  },
  {
    id: 'maintain-automated-hearth-equilibrium',
    order: 21,
    title: 'Hold 850–950°C automatically for 20 seconds',
    hint: 'Keep furnace lit between 850–950°C with gear-driven Optimal airflow for 20.0s.',
  },
  {
    id: 'approach-barometric-tubes',
    order: 22,
    title: 'Approach the Barometric Tubes',
    hint: 'Step up beneath or onto the workbench by the 3 vertical Barometric Tubes.',
  },
  {
    id: 'inspect-barometric-tubes',
    order: 23,
    title: 'Open Barometric Tube Controls',
    hint: 'Press E near the Barometric Tubes to inspect pressure, levels, and heat valves.',
  },
  {
    id: 'adjust-barometric-valves',
    order: 24,
    title: 'Regulate heat control valves',
    hint: 'Adjust tube heat valves (0–100%) to channel Cinder Hearth heat into the columns.',
  },
  {
    id: 'boil-all-barometric-tubes',
    order: 25,
    title: 'Bring all 3 tubes to boiling (97.8°C)',
    hint: 'Keep hearth heated and open valves until all three water columns boil steadily.',
  },
  {
    id: 'maintain-stable-boiling',
    order: 26,
    title: 'Hold stable boiling for 15 seconds',
    hint: 'Sustain pressure-dependent boiling across all 3 tubes for 15.0s without running empty.',
  },
  {
    id: 'record-tube-measurements',
    order: 27,
    title: 'Record boiling readings from all 3 tubes',
    hint: 'Click Record Reading on Tubes A, B, and C while boiling near 97.8°C.',
  },
  {
    id: 'approach-hypsometer-instrument',
    order: 28,
    title: 'Approach the Hypsometer Instrument',
    hint: 'Step to the brass Hypsometer Instrument on the right end of the stone workbench.',
  },
  {
    id: 'inspect-hypsometer-instrument',
    order: 29,
    title: 'Inspect the instrument and identify measurement error',
    hint: 'Press E near the Hypsometer Instrument to inspect its +2.5°C offset and scale drift.',
  },
  {
    id: 'calibrate-zero-reference',
    order: 30,
    title: 'Calibrate the zero-point reference',
    hint: 'Select Ref A (0.0°C), wait 3.0s to settle, dial Zero-Point Offset within ±0.3°C, and verify Ref A.',
  },
  {
    id: 'calibrate-upper-reference',
    order: 31,
    title: 'Calibrate the upper temperature reference',
    hint: 'Select Ref B (100.0°C), wait 3.0s to settle, adjust Scale Factor within ±0.3°C, and verify Ref B.',
  },
  {
    id: 'verify-calibration-standards',
    order: 32,
    title: 'Verify both calibration standards',
    hint: 'Confirm Two-Point Calibration after both Reference A (0°C) and Reference B (100°C) pass within ±0.3°C.',
  },
  {
    id: 'measure-barometric-tube-a',
    order: 33,
    title: 'Obtain a valid measurement from Tube A',
    hint: 'Connect probe to boiling Tube A, wait for 3.0s lag + 5.0s steady boiling, and click Record Measurement.',
  },
  {
    id: 'measure-barometric-tube-b',
    order: 34,
    title: 'Obtain a valid measurement from Tube B',
    hint: 'Connect probe to boiling Tube B, hold 5.0s stable boiling within ±0.3°C, and record Tube B.',
  },
  {
    id: 'measure-barometric-tube-c',
    order: 35,
    title: 'Obtain a valid measurement from Tube C',
    hint: 'Connect probe to boiling Tube C, hold 5.0s stable boiling within ±0.3°C, and record Tube C.',
  },
  {
    id: 'complete-hypsometer-analysis',
    order: 36,
    title: 'Complete the scientific measurement analysis',
    hint: 'Inspect the 3 consistent tube readings, mean boiling temperature, and uncertainty, then click Complete Analysis.',
  },
  {
    id: 'approach-elevation-workbench',
    order: 37,
    title: 'Approach the Elevation Calculation Workbench',
    hint: 'Walk to the Blacksmith Workbench calculation station below the barometric apparatus.',
  },
  {
    id: 'inspect-elevation-station',
    order: 38,
    title: 'Open the Elevation Calculation Station',
    hint: 'Press E at the Blacksmith Workbench (or cycle with Q) to inspect the Elevation Station.',
  },
  {
    id: 'import-hypsometer-measurements',
    order: 39,
    title: 'Import 3 validated boiling measurements',
    hint: 'Click Calculate: Import Readings (Stage A) to transfer Tube A, B, and C measurements.',
  },
  {
    id: 'calculate-mean-boiling-temp',
    order: 40,
    title: 'Calculate the mean boiling temperature',
    hint: 'Run Stage B to compute the mean boiling point and spread from your 3 tube readings.',
  },
  {
    id: 'convert-temp-to-pressure',
    order: 41,
    title: 'Convert temperature to atmospheric pressure',
    hint: 'Run Stage C to apply the Antoine equation and convert boiling temperature into kPa.',
  },
  {
    id: 'convert-pressure-to-elevation',
    order: 42,
    title: 'Convert pressure into estimated elevation',
    hint: 'Run Stage D to compute estimated elevation above sea level using the Standard Atmosphere equation.',
  },
  {
    id: 'review-elevation-uncertainty',
    order: 43,
    title: 'Review elevation measurement uncertainty',
    hint: 'Run Stage E to evaluate the lower and upper plausible elevation bounds.',
  },
  {
    id: 'submit-elevation-results',
    order: 44,
    title: 'Submit verified elevation results',
    hint: 'Complete Stage F by clicking Submit Results to log your survey in the Scientific Observation Journal.',
  },
  {
    id: 'review-observation-journal',
    order: 45,
    title: 'Review the completed scientific observation journal',
    hint: 'Open The Forge Master’s Trial at the Blacksmith Workbench and inspect your logged survey entry.',
  },
  {
    id: 'verify-trial-readiness',
    order: 46,
    title: 'Verify the final scientific experiment and equipment readiness',
    hint: 'Confirm gears, hypsometer calibration, and elevation results all pass the readiness checklist.',
  },
  {
    id: 'review-resource-efficiency',
    order: 47,
    title: 'Review resource consumption and operational efficiency',
    hint: 'Inspect your charcoal, water, active time, and safety efficiency ledger in the Trial panel.',
  },
  {
    id: 'submit-forge-masters-trial',
    order: 48,
    title: 'Submit the Forge Master’s Trial',
    hint: 'Confirm final completion at the Blacksmith Workbench to submit The Forge Master’s Trial.',
  },
  {
    id: 'receive-performance-evaluation',
    order: 49,
    title: 'Receive the final performance evaluation',
    hint: 'Review your 100-point scientific evaluation, star rank, and earned achievements.',
  },
  {
    id: 'complete-foothill-forge',
    order: 50,
    title: 'Complete Foothill Forge and unlock High Ridge Hearth',
    hint: 'Level 1 is conquered — High Ridge Hearth is unlocked in Level Selection.',
  },
];

export const HIGH_RIDGE_OBJECTIVES: readonly TutorialObjectiveSpec[] = [
  {
    id: 'l2-explore-frozen-forge',
    order: 1,
    title: 'Explore Mountain Forge',
    hint: 'Walk across High Ridge Hearth and approach Charcoal Storage, Cinder Hearth, or the Weather Station.',
    stationHint: 'Walk Left / Right (A/D)',
  },
  {
    id: 'l2-inspect-weather-station',
    order: 2,
    title: 'Inspect Weather Station',
    hint: 'Approach the Mountain Weather Station by the frost window and press E to review alpine conditions.',
    stationHint: 'Mountain Weather Station',
  },
  {
    id: 'l2-collect-charcoal',
    order: 3,
    title: 'Collect Rationed Charcoal',
    hint: 'Collect charcoal from Charcoal Storage (80 units available; 20 carry cap).',
    stationHint: 'Charcoal Storage',
  },
  {
    id: 'l2-load-cinder-hearth',
    order: 4,
    title: 'Load Cinder Hearth',
    hint: 'Carry charcoal to the heavy iron Cinder Hearth and load the firebox hopper (recommended 20–30 units).',
    stationHint: 'Cinder Hearth',
  },
  {
    id: 'l2-ignite-cinder-hearth',
    order: 5,
    title: 'Ignite Cinder Hearth',
    hint: 'Ignite the furnace inside Furnace Controls to overcome the −10°C alpine cold.',
    stationHint: 'Cinder Hearth',
  },
  {
    id: 'l2-inspect-wind-protection',
    order: 6,
    title: 'Inspect Wind Protection',
    hint: 'Approach the Furnace Wind Shield shutter beside Cinder Hearth and press E to inspect wind exposure.',
    stationHint: 'Furnace Wind Shield',
  },
  {
    id: 'l2-adjust-wind-shield',
    order: 7,
    title: 'Raise Wind Shield',
    hint: 'Raise the Furnace Wind Shield shutter (to ≥ 50%, ideally 75–100%) to block ridge gusts while keeping ventilation open.',
    stationHint: 'Furnace Wind Shield',
  },
  {
    id: 'l2-operate-bellows',
    order: 8,
    title: 'Operate Bellows Assembly',
    hint: 'Jump onto the central deck, open the Bellows Assembly (E), and pump airflow toward the 60%–80% Optimal band.',
    stationHint: 'Bellows Assembly',
  },
  {
    id: 'l2-reach-stable-operating-temp',
    order: 9,
    title: 'Stabilize Hearth Heat',
    hint: 'Bring Cinder Hearth to 850°C–950°C while maintaining 60%–80% Optimal airflow.',
    stationHint: 'Cinder Hearth & Bellows',
  },
  {
    id: 'l2-maintain-stability-20s',
    order: 10,
    title: 'Hold 20s Stability',
    hint: 'Hold 850°C–950°C and 60%–80% airflow continuously for 20s without overheating or running out of charcoal.',
    stationHint: 'Wind Shield & Bellows',
  },
  {
    id: 'l2-complete-frozen-hearth',
    order: 11,
    title: 'The Frozen Hearth Complete',
    hint: 'Hearth stabilized against alpine gusts — prepare for advanced mechanical challenges.',
    stationHint: 'High Ridge Hearth',
  },
  {
    id: 'l2-approach-advanced-gears',
    order: 12,
    title: 'Approach Advanced Gear Mechanism',
    hint: 'Walk to the heavy iron Coupled Gear Mechanism on the far right bay of High Ridge Hearth.',
    stationHint: 'Coupled Gear Mechanism',
  },
  {
    id: 'l2-inspect-frozen-transmission',
    order: 13,
    title: 'Inspect The Frozen Transmission',
    hint: 'Press E at the Coupled Gear Mechanism to inspect the compound shafts and 12T–60T gear rack.',
    stationHint: 'Coupled Gear Mechanism',
  },
  {
    id: 'l2-assemble-compound-gears',
    order: 14,
    title: 'Assemble Compound Gear Train',
    hint: 'Mount meshed gears from Input to Compound Front, Compound Rear, and Output without overlaps or jams.',
    stationHint: 'Coupled Gear Mechanism',
  },
  {
    id: 'l2-establish-cw-compound-path',
    order: 15,
    title: 'Couple Compound Shafts (CW)',
    hint: 'Complete at least 2 external meshes using the shared Compound Shaft to achieve Clockwise (CW) output rotation.',
    stationHint: 'Coupled Gear Mechanism',
  },
  {
    id: 'l2-achieve-frozen-speed-torque',
    order: 16,
    title: 'Achieve 15–25 RPM & ≥25 Torque',
    hint: 'Configure the compound ratio to deliver 15–25 RPM CW and at least 25 simulated torque units with zero diverted branch loss.',
    stationHint: 'Coupled Gear Mechanism',
  },
  {
    id: 'l2-operate-frozen-transmission-15s',
    order: 17,
    title: 'Stabilize Transmission for 15s',
    hint: 'Start Transmission and run your valid compound gear network steadily for 15 consecutive seconds.',
    stationHint: 'Coupled Gear Mechanism',
  },
  {
    id: 'l2-inspect-equipment-condition',
    order: 18,
    title: 'Inspect Equipment Condition',
    hint: 'Use Inspect Condition in Equipment Maintenance to check cold-start resistance and bearing stress.',
    stationHint: 'Equipment Maintenance',
  },
  {
    id: 'l2-apply-gear-lubrication',
    order: 19,
    title: 'Apply Gear Lubricant',
    hint: 'Apply lubricant (5 discrete charges available) to reduce cold-start bearing friction and mechanical stress.',
    stationHint: 'Equipment Maintenance',
  },
  {
    id: 'l2-engage-auto-bellows-level2',
    order: 20,
    title: 'Engage Automatic Bellows Drive',
    hint: 'Click Engage Bellows in the Advanced Gear Control Panel to power the bellows mechanically.',
    stationHint: 'Coupled Gear Mechanism',
  },
  {
    id: 'l2-balance-wind-shield-and-bellows',
    order: 21,
    title: 'Balance Wind Shield & Drive',
    hint: 'Keep Wind Shield raised (≥ 50%, ideally 75–100%) while automatic bellows drive runs below Critical stress.',
    stationHint: 'Wind Shield & Gears',
  },
  {
    id: 'l2-maintain-optimal-airflow-wind',
    order: 22,
    title: 'Hold 60–80% Auto Airflow',
    hint: 'Tune the Draft Vent (70–100%) and Wind Shield so gear-driven airflow settles inside the 60%–80% Optimal zone.',
    stationHint: 'Bellows & Wind Shield',
  },
  {
    id: 'l2-stabilize-hearth-temp-wind',
    order: 23,
    title: 'Stabilize Hearth Heat (850–950°C)',
    hint: 'Keep charcoal loaded in Cinder Hearth and hold 850°C–950°C under automatic bellows drive.',
    stationHint: 'Cinder Hearth & Gears',
  },
  {
    id: 'l2-keep-stress-below-critical',
    order: 24,
    title: 'Maintain Safe Mechanical Stress',
    hint: 'Keep Equipment Condition below Critical while 850–950°C furnace heat and 60–80% airflow hold together.',
    stationHint: 'Gear Maintenance & Hearth',
  },
  {
    id: 'l2-complete-mountain-wind-30s',
    order: 25,
    title: 'Hold Mountain Wind Challenge (30s)',
    hint: 'Maintain 850–950°C, 60–80% airflow, automatic bellows operation, and < Critical stress for 30 consecutive seconds.',
    stationHint: 'Against the Mountain Wind',
  },
  {
    id: 'l2-complete-against-mountain-wind',
    order: 26,
    title: 'Against the Mountain Wind Complete',
    hint: 'High Ridge automatic bellows and compound transmission mastered — ready for high-altitude scientific experiments.',
    stationHint: 'High Ridge Hearth',
  },
  {
    id: 'l2-approach-barometric-tubes',
    order: 27,
    title: 'Approach High-Altitude Barometric Tubes',
    hint: 'Step up to the 3 glass Barometric Tubes above the alpine workbench.',
    stationHint: 'Barometric Tubes',
  },
  {
    id: 'l2-inspect-barometric-tubes',
    order: 28,
    title: 'Inspect Mountain Barometric Apparatus',
    hint: 'Press E at the Barometric Tubes to inspect water columns, heat valves, and alpine heat loss.',
    stationHint: 'Barometric Tubes',
  },
  {
    id: 'l2-prepare-barometric-water',
    order: 29,
    title: 'Verify & Prepare Barometric Water Columns',
    hint: 'Confirm all 3 barometric tubes are filled (refill from the 2400 mL mountain reservoir whenever needed).',
    stationHint: 'Barometric Tubes',
  },
  {
    id: 'l2-adjust-heat-valves',
    order: 30,
    title: 'Regulate High-Altitude Heat Valves',
    hint: 'Adjust tube heat transfer valves to overcome alpine heat loss while conserving water.',
    stationHint: 'Barometric Tubes',
  },
  {
    id: 'l2-boil-all-mountain-tubes',
    order: 31,
    title: 'Bring All 3 Tubes to Local Boiling',
    hint: 'Keep hearth, optimal airflow, compound drive, and wind shield (≥75%) active until all 3 columns boil.',
    stationHint: 'Barometric Tubes',
  },
  {
    id: 'l2-maintain-mountain-boiling-20s',
    order: 32,
    title: 'Maintain Stable Mountain Boiling (20s)',
    hint: 'Hold steady boiling across all 3 tubes for 20 consecutive seconds with wind protection and automatic drive active.',
    stationHint: 'The Mountain Boiling Experiment',
  },
  {
    id: 'l2-record-mountain-boiling-obs',
    order: 33,
    title: 'Record Three Valid Boiling Observations',
    hint: 'Record steady boiling observations from Tubes A, B, and C to complete The Mountain Boiling Experiment.',
    stationHint: 'Barometric Tubes',
  },
  {
    id: 'l2-approach-hypsometer',
    order: 34,
    title: 'Approach the Cold-Soaked Hypsometer',
    hint: 'Move to the brass Hypsometer Instrument on the right end of the stone workbench.',
    stationHint: 'Hypsometer Instrument',
  },
  {
    id: 'l2-inspect-cold-hypsometer',
    order: 35,
    title: 'Inspect Hypsometer & Cold-Start Drift',
    hint: 'Press E to open Hypsometer Controls and inspect sub-zero thermal drift, offset, and scale error.',
    stationHint: 'Hypsometer Instrument',
  },
  {
    id: 'l2-stabilize-cold-hypsometer',
    order: 36,
    title: 'Thermally Stabilize the Hypsometer',
    hint: 'Activate Thermal Stabilization and wait for cold-start sensor drift to dissipate before calibrating.',
    stationHint: 'Hypsometer Instrument',
  },
  {
    id: 'l2-calibrate-lower-reference',
    order: 37,
    title: 'Calibrate Certified 0.0°C Reference',
    hint: 'Select Certified Ref A (0.0°C), wait 4.0s to settle, adjust Zero-Point Offset within ±0.30°C, and verify.',
    stationHint: 'Hypsometer Instrument',
  },
  {
    id: 'l2-calibrate-upper-reference',
    order: 38,
    title: 'Calibrate Certified 100.0°C Reference',
    hint: 'Select Certified Ref B (100.0°C), wait 4.0s to settle, tune Scale Factor within ±0.30°C, and verify.',
    stationHint: 'Hypsometer Instrument',
  },
  {
    id: 'l2-verify-cold-calibration',
    order: 39,
    title: 'Confirm Two-Point Cold Calibration',
    hint: 'Confirm calibration after both certified 0.0°C and 100.0°C reference standards pass within ±0.30°C.',
    stationHint: 'Hypsometer Instrument',
  },
  {
    id: 'l2-measure-mountain-tube-a',
    order: 40,
    title: 'Measure High-Altitude Tube A (7s Hold)',
    hint: 'Connect probe to boiling Tube A, wait 4.0s lag + 7.0s steady boiling, and record Tube A.',
    stationHint: 'Hypsometer Instrument',
  },
  {
    id: 'l2-measure-mountain-tube-b',
    order: 41,
    title: 'Measure High-Altitude Tube B (7s Hold)',
    hint: 'Connect probe to boiling Tube B, hold 7.0s steady boiling without interruption, and record Tube B.',
    stationHint: 'Hypsometer Instrument',
  },
  {
    id: 'l2-measure-mountain-tube-c',
    order: 42,
    title: 'Measure High-Altitude Tube C (7s Hold)',
    hint: 'Connect probe to boiling Tube C, hold 7.0s steady boiling without interruption, and record Tube C.',
    stationHint: 'Hypsometer Instrument',
  },
  {
    id: 'l2-validate-cold-dataset',
    order: 43,
    title: 'Validate High-Altitude Dataset',
    hint: 'Inspect mean boiling temperature, sample standard deviation, uncertainty, and click Complete Analysis.',
    stationHint: 'Precision in the Cold',
  },
  {
    id: 'l2-inspect-elevation-station',
    order: 44,
    title: 'Open High-Altitude Elevation Station',
    hint: 'Approach the Blacksmith Workbench and press E to open the Elevation Calculation Station.',
    stationHint: 'Elevation Calculation Station',
  },
  {
    id: 'l2-import-mountain-dataset',
    order: 45,
    title: 'Import Validated Mountain Readings',
    hint: 'Run Stage A to import all 3 calibrated high-altitude boiling observations from the Hypsometer.',
    stationHint: 'Elevation Calculation Station',
  },
  {
    id: 'l2-calculate-mountain-pressure',
    order: 46,
    title: 'Calculate Mean Temp & Atmospheric Pressure',
    hint: 'Complete Stages B and C using the Antoine equation to derive local atmospheric pressure in kPa.',
    stationHint: 'Elevation Calculation Station',
  },
  {
    id: 'l2-calculate-mountain-elevation',
    order: 47,
    title: 'Calculate High-Altitude Elevation & Uncertainty',
    hint: 'Complete Stages D and E using the Standard Atmosphere equation and review elevation uncertainty bounds.',
    stationHint: 'Elevation Calculation Station',
  },
  {
    id: 'l2-submit-mountain-results',
    order: 48,
    title: 'Submit Verified Mountain Elevation',
    hint: 'Complete Stage F to log a valid High Ridge Hearth survey (≤250 m error) into the Observation Journal.',
    stationHint: 'Elevation Calculation Station',
  },
  {
    id: 'l2-review-comparative-analysis',
    order: 49,
    title: 'Review Comparative Scientific Analysis',
    hint: 'Inspect the Foothill Forge vs High Ridge Hearth comparison charts and confirm comparative review.',
    stationHint: 'Comparative Analysis',
  },
  {
    id: 'l2-complete-height-of-mountain',
    order: 50,
    title: 'The Height of the Mountain Complete',
    hint: 'High-altitude barometric boiling, cold hypsometry, and elevation determination verified!',
    stationHint: 'High Ridge Hearth',
  },
  {
    id: 'l2-approach-workbench-summit',
    order: 51,
    title: 'Approach the Scientific Workbench',
    hint: 'Walk to the stone Blacksmith Workbench to convene The Summit Master’s Trial.',
    stationHint: 'Scientific Workbench',
  },
  {
    id: 'l2-review-summit-trial-reqs',
    order: 52,
    title: 'Review Summit Master’s Trial Requirements',
    hint: 'Open the Scientific Workbench and review all five stages of The Summit Master’s Trial.',
    stationHint: 'Summit Master’s Trial',
  },
  {
    id: 'l2-verify-mechanical-mastery',
    order: 53,
    title: 'Verify Mechanical Mastery (Stage 1)',
    hint: 'Verify your compound gear transmission, safe equipment condition, and automatic bellows record.',
    stationHint: 'Summit Master’s Trial',
  },
  {
    id: 'l2-verify-environmental-mastery',
    order: 54,
    title: 'Verify Environmental Mastery (Stage 2)',
    hint: 'Verify alpine furnace stabilization under sub-zero cold and mountain wind protection.',
    stationHint: 'Summit Master’s Trial',
  },
  {
    id: 'l2-verify-scientific-precision',
    order: 55,
    title: 'Verify Scientific Precision (Stage 3)',
    hint: 'Verify certified two-point cold calibration, three boiling observations, and dataset validation.',
    stationHint: 'Summit Master’s Trial',
  },
  {
    id: 'l2-verify-mountain-elevation',
    order: 56,
    title: 'Verify Mountain Elevation Results (Stage 4)',
    hint: 'Verify your Antoine pressure, mountain elevation estimate, and uncertainty bounds within ±250 m.',
    stationHint: 'Summit Master’s Trial',
  },
  {
    id: 'l2-review-l2-resource-efficiency',
    order: 57,
    title: 'Review Resource & Equipment Efficiency',
    hint: 'Inspect your High Ridge charcoal, water, lubricant maintenance, and environmental stability ledger.',
    stationHint: 'Summit Master’s Trial',
  },
  {
    id: 'l2-prepare-final-scientific-report',
    order: 58,
    title: 'Prepare Final Comparative Scientific Report',
    hint: 'Confirm your comparative Foothill Forge vs. High Ridge Hearth survey findings for final submission.',
    stationHint: 'Summit Master’s Trial',
  },
  {
    id: 'l2-submit-summit-masters-trial',
    order: 59,
    title: 'Submit The Summit Master’s Trial',
    hint: 'Submit The Summit Master’s Trial at the Scientific Workbench to conclude High Ridge Hearth.',
    stationHint: 'Summit Master’s Trial',
  },
  {
    id: 'l2-complete-ember-hypsometer',
    order: 60,
    title: 'Complete High Ridge Hearth & Ember Hypsometer',
    hint: 'All sixty alpine objectives conquered — the complete Ember Hypsometer journey is mastered!',
    stationHint: 'Summit Complete',
  },
];

export function getObjectivesForLevel(levelId: string): readonly TutorialObjectiveSpec[] {
  if (levelId === 'level-02-high-ridge-hearth') {
    return HIGH_RIDGE_OBJECTIVES;
  }
  return FOOTHILL_TUTORIAL_OBJECTIVES;
}
