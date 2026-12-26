"""Generate and validate a synthetic network metrics dataset for 6GNetAI.

NOTE: All generated records are synthetic for machine learning development
and testing. They do NOT represent measurements from a real 6G network.
"""

from pathlib import Path

import numpy as np
import pandas as pd

RANDOM_SEED = 42
OUTPUT_PATH = Path(__file__).resolve().parent.parent / "data" / "network_dataset.csv"

REQUIRED_COLUMNS = [
    "download_speed",
    "upload_speed",
    "latency",
    "packet_loss",
    "bandwidth_usage",
    "network_status",
]

# Class profiles use overlapping Gaussian distributions so future ML models
# face a realistic classification problem rather than trivially separable rules.
CLASS_PROFILES = {
    "Optimal": {
        "count": 300,
        "download_speed": (900.0, 75.0, 620.0, 1000.0),
        "upload_speed": (430.0, 48.0, 260.0, 520.0),
        "latency": (9.0, 2.8, 2.5, 22.0),
        "packet_loss": (0.10, 0.12, 0.0, 0.85),
        "bandwidth_usage": (48.0, 11.0, 18.0, 76.0),
    },
    "Normal": {
        "count": 360,
        "download_speed": (740.0, 85.0, 480.0, 960.0),
        "upload_speed": (320.0, 52.0, 175.0, 470.0),
        "latency": (16.0, 4.2, 6.0, 31.0),
        "packet_loss": (0.55, 0.38, 0.0, 2.1),
        "bandwidth_usage": (69.0, 9.5, 42.0, 88.0),
    },
    "Warning": {
        "count": 300,
        "download_speed": (545.0, 90.0, 280.0, 790.0),
        "upload_speed": (215.0, 48.0, 95.0, 360.0),
        "latency": (27.5, 6.5, 13.0, 48.0),
        "packet_loss": (1.85, 0.85, 0.35, 4.8),
        "bandwidth_usage": (82.0, 7.5, 62.0, 97.0),
    },
    "Critical": {
        "count": 240,
        "download_speed": (300.0, 100.0, 60.0, 610.0),
        "upload_speed": (115.0, 48.0, 20.0, 270.0),
        "latency": (49.0, 13.0, 24.0, 95.0),
        "packet_loss": (4.60, 1.90, 1.5, 14.0),
        "bandwidth_usage": (92.0, 5.5, 74.0, 99.9),
    },
}


def generate_dataset(seed: int = RANDOM_SEED) -> pd.DataFrame:
    """Create a shuffled, reproducible synthetic network dataset."""
    rng = np.random.default_rng(seed)
    frames = []

    for status, profile in CLASS_PROFILES.items():
        n = profile["count"]

        bw_mean, bw_std, bw_min, bw_max = profile["bandwidth_usage"]
        bandwidth_usage = np.clip(rng.normal(bw_mean, bw_std, n), bw_min, bw_max)
        # Normalized load offset introduces realistic feature correlation:
        # higher bandwidth usage slightly reduces speeds and increases delay.
        load_offset = (bandwidth_usage - bw_mean) / bw_std

        dl_mean, dl_std, dl_min, dl_max = profile["download_speed"]
        download_speed = np.clip(
            rng.normal(dl_mean, dl_std, n) - load_offset * 18.0, dl_min, dl_max
        )

        ul_mean, ul_std, ul_min, ul_max = profile["upload_speed"]
        upload_speed = np.clip(
            rng.normal(ul_mean, ul_std, n) - load_offset * 9.0, ul_min, ul_max
        )

        lat_mean, lat_std, lat_min, lat_max = profile["latency"]
        latency = np.clip(
            rng.normal(lat_mean, lat_std, n) + load_offset * 1.6, lat_min, lat_max
        )

        loss_mean, loss_std, loss_min, loss_max = profile["packet_loss"]
        packet_loss = np.clip(
            rng.normal(loss_mean, loss_std, n) + load_offset * 0.12, loss_min, loss_max
        )

        frames.append(
            pd.DataFrame(
                {
                    "download_speed": np.round(download_speed, 2),
                    "upload_speed": np.round(upload_speed, 2),
                    "latency": np.round(latency, 2),
                    "packet_loss": np.round(packet_loss, 2),
                    "bandwidth_usage": np.round(bandwidth_usage, 2),
                    "network_status": status,
                }
            )
        )

    df = pd.concat(frames, ignore_index=True)
    df = df.sample(frac=1.0, random_state=seed).reset_index(drop=True)
    return df


def validate_dataset(df: pd.DataFrame) -> None:
    """Validate schema, ranges, completeness, and class balance."""
    numeric_cols = [
        "download_speed",
        "upload_speed",
        "latency",
        "packet_loss",
        "bandwidth_usage",
    ]
    expected_classes = set(CLASS_PROFILES.keys())

    assert len(df) >= 1000, f"Expected at least 1,000 rows, got {len(df)}"
    assert list(df.columns) == REQUIRED_COLUMNS, f"Unexpected columns: {list(df.columns)}"
    assert int(df.isna().sum().sum()) == 0, "Dataset contains missing values"
    assert int(df.duplicated().sum()) == 0, "Dataset contains duplicate rows"

    for col in numeric_cols:
        assert pd.api.types.is_numeric_dtype(df[col]), f"{col} is not numeric"
        assert np.isfinite(df[col]).all(), f"{col} contains non-finite values"

    assert (df["download_speed"] >= 0).all(), "Negative download_speed found"
    assert (df["upload_speed"] >= 0).all(), "Negative upload_speed found"
    assert (df["latency"] > 0).all(), "Non-positive latency found"
    assert df["packet_loss"].between(0, 100).all(), "packet_loss out of [0, 100]"
    assert df["bandwidth_usage"].between(0, 100).all(), "bandwidth_usage out of [0, 100]"

    actual_classes = set(df["network_status"].unique())
    assert actual_classes == expected_classes, f"Class mismatch: {actual_classes}"


def print_report(df: pd.DataFrame) -> None:
    """Print dataset dimensions, summary statistics, class balance, and overlap check."""
    print(f"SHAPE: {df.shape[0]} rows x {df.shape[1]} columns")
    print(f"MISSING_VALUES: {int(df.isna().sum().sum())}")
    print(f"DUPLICATE_ROWS: {int(df.duplicated().sum())}")

    print("\nCLASS_DISTRIBUTION:")
    counts = df["network_status"].value_counts()
    for status in CLASS_PROFILES:
        count = int(counts.get(status, 0))
        pct = (count / len(df)) * 100
        print(f"  {status:8s}: {count:4d} ({pct:5.1f}%)")

    print("\nSUMMARY_STATISTICS:")
    print(df.describe().round(2).to_string())

    print("\nPER_CLASS_RANGES (min .. max):")
    range_df = df.groupby("network_status")[
        ["download_speed", "upload_speed", "latency", "packet_loss", "bandwidth_usage"]
    ].agg(["min", "max"]).round(2)
    print(range_df.loc[list(CLASS_PROFILES.keys())].to_string())

    print("\nSAMPLE_ROWS (first 8):")
    print(df.head(8).to_string(index=False))


def main() -> None:
    df = generate_dataset()
    validate_dataset(df)

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(OUTPUT_PATH, index=False)

    # Re-read the saved CSV to validate the exact artifact written to disk
    loaded = pd.read_csv(OUTPUT_PATH)
    validate_dataset(loaded)

    print(f"SAVED_TO: {OUTPUT_PATH}")
    print("VALIDATION: ALL_CHECKS_PASSED\n")
    print_report(loaded)


if __name__ == "__main__":
    main()
