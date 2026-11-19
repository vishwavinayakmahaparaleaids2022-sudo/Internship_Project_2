"""
Preprocessing pipelines for numerical and categorical feature transformations.
"""
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from ml.config import CATEGORICAL_FEATURES, NUMERICAL_FEATURES


def build_preprocessing_pipeline() -> ColumnTransformer:
    """
    Constructs a ColumnTransformer for preprocessing.
    - Numerical features: Imputed with median and scaled using StandardScaler.
    - Categorical features: Imputed with 'missing' and encoded using OneHotEncoder(handle_unknown='ignore').
    """
    numeric_transformer = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )

    categorical_transformer = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="constant", fill_value="missing")),
            ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
        ]
    )

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", numeric_transformer, NUMERICAL_FEATURES),
            ("cat", categorical_transformer, CATEGORICAL_FEATURES),
        ],
        remainder="drop",
    )

    return preprocessor
