import 'package:flutter/material.dart';
import 'package:recomind/textfieldpage.dart';

// Karşılama ekranını ve Appbar'ı içeren ayrı bir widget
class WelcomePage extends StatelessWidget {
  const WelcomePage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text(
          "RecoMind",
          style: TextStyle(
            color: Colors.blueGrey,
            fontWeight: FontWeight.bold,
            fontSize: 24,
            letterSpacing: 1.5,
          ),
        ),
        actions: [
          IconButton(
            icon: const Icon(
              Icons.notifications_none_rounded,
              color: Colors.black54,
            ),
            onPressed: () {},
          ),
        ],
      ),
      body: TextFieldPage(),
    );
  }
}
