# ce fichier réinitialise le compte admin avec des identifiants par défaut
from app import app, db
from models import User

with app.app_context():
    print("\n🔄 Réinitialisation du compte admin...\n")
    
    # Supprimer l'ancien admin
    old_admin = User.query.filter_by(username='admin').first()
    if old_admin:
        db.session.delete(old_admin)
        db.session.commit()
        print("✅ Ancien admin supprimé")
    
    # Créer le nouvel admin
    new_admin = User(
        username='admin',
        email='admin@quiz.com',
        role='admin'
    )
    new_admin.set_password('admin123')
    
    db.session.add(new_admin)
    db.session.commit()
    
    print("✅ Nouvel admin créé")
    print(f"   Username : admin")
    print(f"   Password : admin123")
    print(f"   Hash     : {new_admin.password[:50]}...")
    
    # Tester immédiatement
    if new_admin.check_password('admin123'):
        print("\n✅ VÉRIFICATION : Le mot de passe fonctionne !\n")
    else:
        print("\n❌ ERREUR : Le mot de passe ne fonctionne pas !\n")