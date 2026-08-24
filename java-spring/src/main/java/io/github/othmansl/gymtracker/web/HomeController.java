package io.github.othmansl.gymtracker.web;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class HomeController {

    @GetMapping("/")
    public String home(Model model) {
        model.addAttribute("appName", "Gym Tracker");
        model.addAttribute("stack", "Spring Boot and Thymeleaf");
        return "home";
    }
}