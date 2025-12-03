import pandas as pd
import pickle
from sklearn.linear_model import LogisticRegression

# Load dummy data
df = pd.read_csv('dummy_data.csv')
X = df[['Feature1', 'Feature2', 'Feature3', 'Feature4']]
y = df['Target']

# Train model
model = LogisticRegression(max_iter=200, random_state=42)
model.fit(X, y)

# Save model
with open('dummy_model.pkl', 'wb') as f:
    pickle.dump(model, f)

print("✅ dummy_model.pkl created successfully!")
