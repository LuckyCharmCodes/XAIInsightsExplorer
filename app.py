import os
import pandas as pd
import numpy as np
import shap
import lime
import lime.lime_tabular
import pickle
import matplotlib
matplotlib.use('Agg') # Use non-interactive backend
import matplotlib.pyplot as plt
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.base import is_classifier, is_regressor
import base64
import io

app = Flask(__name__, static_folder='.', static_url_path='')
CORS(app)

# Global state (for demo purposes)
STATE = {
    "df": None,
    "model": None,
    "X": None,
    "y": None,
    "X_scaled": None,
    "scaler": None,
    "feature_names": None,
    "target_col": None
}

UPLOAD_FOLDER = 'uploads'
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER, exist_ok=True)

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/upload', methods=['POST'])
def upload_file():
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400
    
    if file:
        filepath = os.path.join(UPLOAD_FOLDER, file.filename)
        file.save(filepath)
        
        try:
            if file.filename.endswith('.csv'):
                df = pd.read_csv(filepath)
                STATE["df"] = df
                return jsonify({
                    "message": "Dataset uploaded successfully", 
                    "columns": df.columns.tolist(),
                    "rows": len(df),
                    "preview": df.head().to_dict(orient='records')
                })
            elif file.filename.endswith('.pkl'):
                with open(filepath, 'rb') as f:
                    model = pickle.load(f)
                STATE["model"] = model
                return jsonify({"message": "Model uploaded successfully", "type": type(model).__name__})
            else:
                return jsonify({"error": "Unsupported file type"}), 400
        except Exception as e:
            return jsonify({"error": str(e)}), 500

@app.route('/train', methods=['POST'])
def train_model():
    data = request.json
    target_col = data.get('target_col')
    
    if STATE["df"] is None:
        return jsonify({"error": "No dataset uploaded"}), 400
    
    if target_col not in STATE["df"].columns:
        return jsonify({"error": "Target column not found"}), 400
    
    STATE["target_col"] = target_col
    
    try:
        # Prepare data
        df = STATE["df"]
        X = df.drop(columns=[target_col])
        y = df[target_col]
        
        # Handle non-numeric columns (simple encoding for demo)
        X = pd.get_dummies(X, drop_first=True)
        STATE["feature_names"] = X.columns.tolist()
        STATE["X"] = X
        STATE["y"] = y
        
        # Scale
        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(X)
        STATE["X_scaled"] = X_scaled
        STATE["scaler"] = scaler
        
        # Train simple model if not uploaded
        if STATE["model"] is None:
            X_train, X_test, y_train, y_test = train_test_split(X_scaled, y, test_size=0.2, random_state=42)
            model = LogisticRegression()
            model.fit(X_train, y_train)
            STATE["model"] = model
            accuracy = model.score(X_test, y_test)
        else:
            # If model exists, just calculate score on whole dataset (simplified)
            accuracy = STATE["model"].score(X_scaled, y)
            
        return jsonify({
            "message": "Model trained/loaded successfully",
            "accuracy": f"{accuracy:.2%}",
            "model_type": type(STATE["model"]).__name__
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

def get_shap_explainer(model, X_sample):
    name = model.__class__.__name__.lower()
    if "forest" in name or "xgb" in name or "lgbm" in name:
        return shap.TreeExplainer(model)
    elif "logistic" in name or "linear" in name:
        return shap.LinearExplainer(model, X_sample)
    else:
        background = shap.sample(X_sample, 50)
        func = model.predict_proba if hasattr(model, "predict_proba") else model.predict
        return shap.KernelExplainer(func, background)

@app.route('/explain', methods=['POST'])
def explain_instance():
    data = request.json
    index = int(data.get('index', 0))
    
    if STATE["model"] is None or STATE["X_scaled"] is None:
        return jsonify({"error": "Model or data not ready"}), 400
        
    if index >= len(STATE["X_scaled"]):
        return jsonify({"error": "Index out of bounds"}), 400
        
    try:
        # Prediction
        instance_scaled = STATE["X_scaled"][index].reshape(1, -1)
        prediction = STATE["model"].predict(instance_scaled)[0]
        try:
            proba = STATE["model"].predict_proba(instance_scaled)[0].max()
        except:
            proba = 1.0 # Fallback for models without proba
            
        true_val = STATE["y"].iloc[index] if STATE["y"] is not None else "N/A"
        
        # SHAP
        explainer = get_shap_explainer(STATE["model"], STATE["X_scaled"])
        shap_values = explainer.shap_values(instance_scaled)
        
        # Handle different SHAP output formats (list for classifiers vs array)
        if isinstance(shap_values, list):
            shap_val = shap_values[1] if len(shap_values) > 1 else shap_values[0] # Assuming binary class 1
        else:
            shap_val = shap_values

        plt.figure(figsize=(10, 4))
        # Flatten SHAP values properly
        if isinstance(shap_val, list):
            shap_val_to_plot = np.array(shap_val[0]) if len(shap_val) > 0 else np.array(shap_val)
        else:
            shap_val_to_plot = np.array(shap_val)
            
        # Ensure it's 1D
        while len(shap_val_to_plot.shape) > 1:
            shap_val_to_plot = shap_val_to_plot[0]
            
        # Create a bar plot showing feature contributions
        features = STATE["feature_names"][:len(shap_val_to_plot)]  # Ensure same length
        colors = ['#FF6B6B' if float(val) < 0 else '#4ECB71' for val in shap_val_to_plot[:len(features)]]
        plt.barh(features, shap_val_to_plot[:len(features)], color=colors)
        plt.xlabel('SHAP Value (Impact on Model Output)', fontsize=10)
        plt.ylabel('Features', fontsize=10)
        plt.title(f'SHAP Feature Importance for Instance {index}', fontsize=12, fontweight='bold')
        plt.grid(axis='x', alpha=0.3)
        plt.tight_layout()
        shap_buf = io.BytesIO()
        plt.savefig(shap_buf, format='png', bbox_inches='tight', dpi=100)
        plt.close()
        shap_buf.seek(0)
        shap_b64 = base64.b64encode(shap_buf.read()).decode('utf-8')
        
        # LIME
        lime_explainer = lime.lime_tabular.LimeTabularExplainer(
            STATE["X_scaled"],
            feature_names=STATE["feature_names"],
            class_names=np.unique(STATE["y"]).astype(str),
            mode='classification' if is_classifier(STATE["model"]) else 'regression'
        )
        
        exp = lime_explainer.explain_instance(
            STATE["X_scaled"][index], 
            STATE["model"].predict_proba if hasattr(STATE["model"], "predict_proba") else STATE["model"].predict
        )
        
        # Get LIME as HTML or Image? Let's try pyplot figure for consistency or html
        # LIME provides as_pyplot_figure()
        fig = exp.as_pyplot_figure()
        lime_buf = io.BytesIO()
        fig.savefig(lime_buf, format='png', bbox_inches='tight')
        plt.close(fig)
        lime_buf.seek(0)
        lime_b64 = base64.b64encode(lime_buf.read()).decode('utf-8')

        return jsonify({
            "prediction": str(prediction),
            "confidence": f"{proba:.2%}",
            "true_value": str(true_val),
            "shap_image": f"data:image/png;base64,{shap_b64}",
            "lime_image": f"data:image/png;base64,{lime_b64}"
        })

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5001)
